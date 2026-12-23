import type { Refusal } from "@slotform/api/operation";
import type { ScopeOfCall } from "@slotform/api/query-invalidation";
import { CallerGone } from "@slotform/ui-core/acts";
import { withdrawConfirmations } from "@slotform/ui-core/react/confirm";
import type { Destination } from "@slotform/ui-core/react/task";
import { dropSecrets } from "@slotform/ui-core/secret";
import type { Caller } from "@slotform/ui-core/task";
import {
	type Query as CachedQuery,
	hashKey,
	type QueryClient,
	type QueryFilters,
} from "@tanstack/react-query";
import { refusalOf } from "./acts.ts";

const SESSION = "auth.session";

const lostListeners = new Set<() => void>();
const movedListeners = new Set<() => void>();
const changeListeners = new Set<() => void>();

const isSession = (query: { queryKey: readonly unknown[] }) =>
	query.queryKey[0] === "slotform" && query.queryKey[1] === SESSION;

const notSession: QueryFilters = { predicate: (query) => !isSession(query) };

function idIn(data: unknown, part: "session" | "user"): string | null {
	const held = (data as Record<string, { id?: unknown } | null> | null)?.[part];
	return typeof held?.id === "string" ? held.id : null;
}

function scopeOf(query: CachedQuery): ScopeOfCall | null {
	const scope = query.meta?.scope as ScopeOfCall | null | undefined;
	return scope && scope.id !== undefined ? scope : null;
}

const losesScope = (refusal: Refusal, scope: ScopeOfCall) =>
	refusal.reason === "missing" &&
	refusal.issues.some(
		(issue) => issue.path.length === 1 && issue.path[0] === scope.key,
	);

/** Reports that a transport heard the caller's authority end (a live socket closed `authority lost`): the client reads the session again and refreshes every observed answer, retiring them all when the caller changed and a scope when its membership ended. */
export function callerLost(): void {
	for (const listener of lostListeners) listener();
}

/** Reports that the caller stayed the same but what it may read changed (the app's authority moved: another context, a revoked grant, a disconnected capability): the client retires the caller's generation and every answer but the session and asks again, as when the caller changes. */
export function authorityMoved(): void {
	for (const listener of movedListeners) listener();
}

/** Runs `listener` when the client retires the previous caller's answers, before it asks again: a transport drops what it holds for the old caller and reopens under the new one. */
export function onCallerChange(listener: () => void): () => void {
	changeListeners.add(listener);
	return () => changeListeners.delete(listener);
}

type Scope = { key: string; id: unknown } | null;

/** The one record of who a client acts as. */
export interface Callers {
	of(scope: Scope): Caller;
	subscribe(listener: () => void): () => void;
	/** Rejects with `CallerGone` once `generation` is no longer the scope's, before any cache is reset. */
	gone(
		scope: Scope,
		generation: string,
	): { left: Promise<never>; stop: () => void };
	/** The scope a refused write proved missing. */
	left(scope: ScopeOfCall): void;
	/** Follows the client's session, refusals and destination until the returned call. */
	watch(): () => void;
}

const scopeHash = (scope: NonNullable<Scope>) => hashKey([scope.key, scope.id]);

const destinations = new WeakMap<QueryClient, string>();

/** Follows who `client` acts as, and retires the generation, then its answers, when that ends: when the session's id changes from one it answered, a signed-in caller's call refuses `unauthenticated`, its authority moved or its destination changed. Every open confirmation is withdrawn, every secret dropped, every query but the session cancelled and reset, and every write waiting or in flight answers `CallerGone`. A scoped call that refuses its scope as missing (the membership ended) retires that scope the same way. A query refused as `unauthenticated` or `forbidden` keeps no answer. */
export function createCallers(client: QueryClient, to: Destination): Callers {
	const queries = client.getQueryCache();
	const mutations = client.getMutationCache();
	const listeners = new Set<() => void>();
	const lostScopes = new Map<string, number>();
	const refusing = new Set<string>();
	const made = new Map<string, Caller>();
	let base: string = crypto.randomUUID();
	let session: string | null | undefined;
	let principal: string | null | undefined;
	let retired = 0;

	const of = (scope: Scope): Caller => {
		const hash = scope === null ? "" : scopeHash(scope);
		const known = made.get(hash);
		if (known) return known;
		const lost = lostScopes.get(hash);
		const caller: Caller = Object.freeze({
			...to,
			principal,
			generation: lost === undefined ? base : `${base}/${lost}`,
		});
		made.set(hash, caller);
		return caller;
	};
	const changed = () => {
		made.clear();
		for (const listener of [...listeners]) listener();
	};
	const drop = () => {
		for (const mutation of mutations.getAll())
			if (mutation.state.status !== "pending") mutations.remove(mutation);
	};

	const retire = () => {
		retired++;
		base = crypto.randomUUID();
		lostScopes.clear();
		refusing.clear();
		dropSecrets();
		changed();
		withdrawConfirmations();
		for (const listener of changeListeners) listener();
		void client.cancelQueries(notSession);
		drop();
		void client.resetQueries(notSession);
	};

	const refused = () => {
		if (typeof session !== "string") return;
		session = undefined;
		principal = undefined;
		retire();
		void client.invalidateQueries({
			predicate: isSession,
			refetchType: "all",
		});
	};

	const leave = (scope: ScopeOfCall, failed?: CachedQuery) => {
		const held = queries.findAll({
			predicate: (query) => {
				const other = scopeOf(query);
				return (
					query !== failed && other?.key === scope.key && other.id === scope.id
				);
			},
		});
		const hash = scopeHash(scope);
		const answered = held.some((query) => query.state.data !== undefined);
		if (refusing.has(hash) && !answered) return;
		refusing.add(hash);
		lostScopes.set(hash, (lostScopes.get(hash) ?? 0) + 1);
		changed();
		const filters: QueryFilters = {
			predicate: (query) => held.includes(query),
		};
		void client.cancelQueries(filters);
		void client.resetQueries(filters);
	};

	const watch = () => {
		const at = hashKey([to.installation, to.origin]);
		const was = destinations.get(client);
		destinations.set(client, at);
		if (was !== undefined && was !== at) retire();

		const answered = (data: unknown) => {
			const id = idIn(data, "session");
			const moved = session !== undefined && id !== session;
			const person = idIn(data, "user");
			const learned = person !== principal;
			session = id;
			principal = person;
			if (moved) retire();
			else if (learned) changed();
		};
		const known = queries.findAll({ predicate: isSession })[0]?.state.data;
		if (known !== undefined) answered(known);

		const stopQueries = queries.subscribe((event) => {
			if (event.type !== "updated") return;
			const { query, action } = event;
			if (isSession(query)) {
				if (action.type === "success") answered(query.state.data);
				return;
			}
			const scope = scopeOf(query);
			if (action.type === "success" && scope) refusing.delete(scopeHash(scope));
			if (action.type !== "error") return;
			const refusal = refusalOf(action.error);
			if (!refusal) return;
			const lost = scope !== null && losesScope(refusal, scope);
			if (
				(refusal.reason === "unauthenticated" ||
					refusal.reason === "forbidden" ||
					lost) &&
				query.state.data !== undefined
			) {
				query.setState({ data: undefined, dataUpdatedAt: 0 });
			}
			if (refusal.reason === "unauthenticated") refused();
			else if (scope && lost) leave(scope, query);
		});
		const stopMutations = mutations.subscribe((event) => {
			if (event.type !== "updated" || event.action.type !== "error") return;
			if (refusalOf(event.action.error)?.reason === "unauthenticated")
				refused();
		});
		const recheck = async () => {
			const before = retired;
			await client.invalidateQueries({
				predicate: isSession,
				refetchType: "all",
			});
			if (retired === before) await client.invalidateQueries(notSession);
		};
		lostListeners.add(recheck);
		movedListeners.add(retire);
		return () => {
			stopQueries();
			stopMutations();
			lostListeners.delete(recheck);
			movedListeners.delete(retire);
		};
	};

	return {
		of,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		gone(scope, generation) {
			let stop = () => {};
			const left = new Promise<never>((_, reject) => {
				const check = () => {
					if (of(scope).generation !== generation) reject(new CallerGone());
				};
				listeners.add(check);
				stop = () => listeners.delete(check);
				check();
			});
			left.catch(() => {});
			return { left, stop: () => stop() };
		},
		left: (scope) => leave(scope),
		watch,
	};
}

/** Whether a refused write proves its scope is gone. */
export function provesLeft(error: unknown, scope: ScopeOfCall): boolean {
	const refusal = refusalOf(error);
	return refusal !== null && losesScope(refusal, scope);
}
