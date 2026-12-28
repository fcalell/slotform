import type { Refusal } from "@slotform/api/operation";
import type { ScopeOfCall } from "@slotform/api/query-invalidation";
import { CallerGone } from "@slotform/ui-core/acts";
import type { Destination } from "@slotform/ui-core/react/task";
import type { Caller } from "@slotform/ui-core/task";
import {
	type Query as CachedQuery,
	hashKey,
	type Mutation as Kept,
	type QueryClient,
	type QueryFilters,
} from "@tanstack/react-query";
import { refusalOf } from "./acts.ts";
import type { Submitted } from "./send.ts";

const SESSION = "auth.session";

type Told = (installation: string | undefined) => void;

const lostListeners = new Set<Told>();
const movedListeners = new Set<Told>();
const changeListeners = new Set<Told>();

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

/** Reports that a transport heard the caller's authority end (a live socket closed `authority lost`): the client reads the session again and refreshes every observed answer, retiring them all when the caller changed and a scope when its membership ended. `installation` names whose authority it is where the app speaks to several, and only its answers are touched. */
export function callerLost(installation?: string): void {
	for (const listener of lostListeners) listener(installation);
}

/** Reports that the caller stayed the same but what it may read changed (the app's authority moved: another context, a revoked grant, a disconnected capability): the client retires the caller's generation and every answer but the session and asks again, as when the caller changes. `installation` names whose authority it is where the app speaks to several, and only its answers are touched. */
export function authorityMoved(installation?: string): void {
	for (const listener of movedListeners) listener(installation);
}

/** Runs `listener` when the client retires the previous caller's answers, before it asks again, with the installation the caller belonged to: a transport drops what it holds for the old caller and reopens under the new one. */
export function onCallerChange(
	listener: (installation: string | undefined) => void,
): () => void {
	changeListeners.add(listener);
	return () => changeListeners.delete(listener);
}

type Scope = { key: string; id: unknown } | null;

/** The one record of who a client acts as on one installation. */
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

const destinations = new WeakMap<
	QueryClient,
	Map<string | undefined, string>
>();

/** Follows who `client` acts as on `installation`, undefined being the page's own, and over its queries and mutations alone retires the generation, then its answers, when that ends: when the session's id changes from one it answered, a signed-in caller's call refuses `unauthenticated`, its authority moved or its destination changed. Every open confirmation is withdrawn, every secret dropped, every query but the session cancelled and reset, and every write waiting or in flight answers `CallerGone`. A scoped call that refuses its scope as missing (the membership ended) retires that scope the same way. A query refused as `unauthenticated` or `forbidden` keeps no answer. */
export function createCallers(
	client: QueryClient,
	to: Destination,
	installation: string | undefined,
): Callers {
	const queries = client.getQueryCache();
	const mutations = client.getMutationCache();
	const own = (query: CachedQuery) => query.meta?.installation === installation;
	const isSession = (query: CachedQuery) =>
		own(query) &&
		query.queryKey[0] === "slotform" &&
		query.queryKey[2] === SESSION;
	const notSession: QueryFilters = {
		predicate: (query) => own(query) && !isSession(query),
	};
	const isOurs = (mutation: Kept) =>
		(mutation.state.variables as Submitted | undefined)?.installation ===
		installation;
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
			if (mutation.state.status !== "pending" && isOurs(mutation))
				mutations.remove(mutation);
	};

	const retire = () => {
		retired++;
		base = crypto.randomUUID();
		lostScopes.clear();
		refusing.clear();
		changed();
		for (const listener of changeListeners) listener(installation);
		void client.cancelQueries(notSession);
		drop();
		void client.resetQueries(notSession);
	};

	const refreshSession = async () => {
		const pending = new Set(
			queries.findAll({
				predicate: (query) =>
					isSession(query) && query.state.fetchStatus !== "idle",
			}),
		);
		await client.cancelQueries({ predicate: isSession });
		await Promise.all(
			queries.findAll({ predicate: isSession }).map((query) => {
				query.invalidate();
				if (query.isDisabled() && !pending.has(query)) return undefined;
				const fresh = query.fetch().catch(() => {});
				return query.state.fetchStatus === "paused" ? undefined : fresh;
			}),
		);
	};

	const refused = () => {
		if (typeof session !== "string") return;
		session = undefined;
		principal = undefined;
		retire();
		void refreshSession();
	};

	const leave = (scope: ScopeOfCall, failed?: CachedQuery) => {
		const held = queries.findAll({
			predicate: (query) => {
				const other = scopeOf(query);
				return (
					own(query) &&
					query !== failed &&
					other?.key === scope.key &&
					other.id === scope.id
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
		const known = destinations.get(client) ?? new Map();
		destinations.set(client, known);
		const was = known.get(installation);
		known.set(installation, at);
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
		const told = queries.findAll({ predicate: isSession })[0]?.state.data;
		if (told !== undefined) answered(told);

		const stopQueries = queries.subscribe((event) => {
			if (event.type !== "updated" || !own(event.query)) return;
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
			if (!isOurs(event.mutation)) return;
			if (refusalOf(event.action.error)?.reason === "unauthenticated")
				refused();
		});
		const recheck = async () => {
			const before = retired;
			await refreshSession();
			if (retired === before) await client.invalidateQueries(notSession);
		};
		const lost: Told = (whose) => {
			if (whose === installation) void recheck();
		};
		const authority: Told = (whose) => {
			if (whose === installation) retire();
		};
		lostListeners.add(lost);
		movedListeners.add(authority);
		return () => {
			stopQueries();
			stopMutations();
			lostListeners.delete(lost);
			movedListeners.delete(authority);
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
