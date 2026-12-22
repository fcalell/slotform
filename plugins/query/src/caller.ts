import type { Refusal } from "@slotform/api/operation";
import type { ScopeOfCall } from "@slotform/api/query-invalidation";
import { withdrawConfirmations } from "@slotform/ui-core/react/confirm";
import type {
	Query as CachedQuery,
	QueryClient,
	QueryFilters,
} from "@tanstack/react-query";
import { refusalOf } from "./acts.ts";

const SESSION = "auth.session";

const lostListeners = new Set<() => void>();
const movedListeners = new Set<() => void>();
const changeListeners = new Set<() => void>();

const isSession = (query: { queryKey: readonly unknown[] }) =>
	query.queryKey[0] === "slotform" && query.queryKey[1] === SESSION;

const notSession: QueryFilters = { predicate: (query) => !isSession(query) };

function sessionIdOf(data: unknown): string | null {
	const session = (data as { session?: { id?: unknown } } | null)?.session;
	return typeof session?.id === "string" ? session.id : null;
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

/** Reports that the caller stayed the same but what it may read changed (the app's authority moved: another context, a revoked grant, a disconnected capability): the client retires every answer but the session and asks again, as when the caller changes. */
export function authorityMoved(): void {
	for (const listener of movedListeners) listener();
}

/** Runs `listener` when the client retires the previous caller's answers, before it asks again: a transport drops what it holds for the old caller and reopens under the new one. */
export function onCallerChange(listener: () => void): () => void {
	changeListeners.add(listener);
	return () => changeListeners.delete(listener);
}

/** Retires the previous caller's answers from `client`: when the session's id changes from one it answered, or a signed-in caller's call refuses `unauthenticated`, every open confirmation is withdrawn, every query but the session is cancelled and reset and every mutation is dropped; when a scoped query refuses its scope as missing (the membership ended), every answer of that scope is reset. A query refused as `unauthenticated` or `forbidden` keeps no answer. */
export function retireOnCallerChange(client: QueryClient): () => void {
	const queries = client.getQueryCache();
	const mutations = client.getMutationCache();
	let known: string | null | undefined;
	let retired = 0;

	const retire = () => {
		retired++;
		withdrawConfirmations();
		for (const listener of changeListeners) listener();
		void client.cancelQueries(notSession);
		mutations.clear();
		void client.resetQueries(notSession);
	};

	const refused = () => {
		if (typeof known !== "string") return;
		known = undefined;
		retire();
		void client.invalidateQueries({
			predicate: isSession,
			refetchType: "all",
		});
	};

	const leaveScope = (failed: CachedQuery, scope: ScopeOfCall) => {
		const held = queries.findAll({
			predicate: (query) => {
				const other = scopeOf(query);
				return (
					query !== failed &&
					query.state.data !== undefined &&
					other?.key === scope.key &&
					other.id === scope.id
				);
			},
		});
		if (held.length === 0) return;
		const filters: QueryFilters = {
			predicate: (query) => held.includes(query),
		};
		void client.cancelQueries(filters);
		void client.resetQueries(filters);
	};

	const stopQueries = queries.subscribe((event) => {
		if (event.type !== "updated") return;
		const { query, action } = event;
		if (isSession(query)) {
			if (action.type !== "success") return;
			const id = sessionIdOf(query.state.data);
			const changed = known !== undefined && id !== known;
			known = id;
			if (changed) retire();
			return;
		}
		if (action.type !== "error") return;
		const refusal = refusalOf(action.error);
		if (!refusal) return;
		const scope = scopeOf(query);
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
		else if (scope && lost) leaveScope(query, scope);
	});

	const stopMutations = mutations.subscribe((event) => {
		if (event.type !== "updated" || event.action.type !== "error") return;
		if (refusalOf(event.action.error)?.reason === "unauthenticated") {
			refused();
		}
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
}
