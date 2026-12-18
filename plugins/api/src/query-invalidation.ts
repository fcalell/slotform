export interface Register {}

export type EntityName = Register extends {
	entity: infer TEntity extends string;
}
	? TEntity
	: string;

/** The scope a read was asked in or a change was made in: the operation's scope key and the id the call carried for it. */
export interface ScopeOfCall {
	readonly key: string;
	readonly id: unknown;
}

/** What a cached query declares about itself in `meta`: the resources its operation reads and the scope its call was made in. */
export interface ReadsMeta {
	readonly reads?: readonly string[];
	readonly scope?: ScopeOfCall | null;
}

/** A committed change: the resources its operation declares it writes and the scope it was made in. */
export interface Change {
	readonly writes: readonly string[];
	readonly scope?: ScopeOfCall | null;
}

export interface InvalidatableQuery {
	queryKey: readonly unknown[];
	meta?: Record<string, unknown> | undefined;
}

export interface InvalidatableQueryClient {
	invalidateQueries(filters: {
		predicate: (query: InvalidatableQuery) => boolean;
	}): Promise<void>;
}

function metaOf(query: InvalidatableQuery): ReadsMeta {
	return (query.meta ?? {}) as ReadsMeta;
}

function sameScope(
	read: ScopeOfCall | null | undefined,
	change: ScopeOfCall | null | undefined,
): boolean {
	if (!read || !change || read.key !== change.key) return true;
	return read.id === change.id;
}

/** Whether a change meets a query: the query reads a resource the change writes, every member of that resource alike, so a list gains a record its filter now matches; a query asked in another id of the change's own scope is not met. */
export function readsMeet(
	change: Change,
): (query: InvalidatableQuery) => boolean {
	const writes = new Set<string>(change.writes);
	return (query) => {
		const meta = metaOf(query);
		return (
			(meta.reads?.some((entity) => writes.has(entity)) ?? false) &&
			sameScope(meta.scope, change.scope)
		);
	};
}

/** Refreshes every cached query a change meets, for a change the client learned of outside a mutation (a live event); resolves once the active ones have refetched. */
export function invalidateForWrites(
	queryClient: InvalidatableQueryClient,
	writes: readonly EntityName[],
	scope?: ScopeOfCall | null,
): Promise<void> {
	return queryClient.invalidateQueries({
		predicate: readsMeet({ writes, scope }),
	});
}
