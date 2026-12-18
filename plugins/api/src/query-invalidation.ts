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

/** The one record of an entity a call names, by its id, for each entity the call names one record of. */
export type RecordsOfCall = Readonly<Record<string, unknown>>;

/** What a cached query declares about itself in `meta`: the resources its operation reads, the records of them its call names and the scope its call was made in. */
export interface ReadsMeta {
	readonly reads?: readonly string[];
	readonly records?: RecordsOfCall;
	readonly scope?: ScopeOfCall | null;
}

/** A committed change: the resources its operation declares it writes, the records of them it names and the scope it was made in. */
export interface Change {
	readonly writes: readonly string[];
	readonly records?: RecordsOfCall;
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

function sameRecord(
	entity: string,
	read: RecordsOfCall | undefined,
	change: RecordsOfCall | undefined,
): boolean {
	if (!read || !change || !(entity in read) || !(entity in change)) {
		return true;
	}
	return read[entity] === change[entity];
}

/** Whether a change meets a query: the query reads a resource the change writes, so a list of it gains a record its filter now matches; where both name one record of that resource, only the same record; a query asked in another id of the change's own scope is not met. */
export function readsMeet(
	change: Change,
): (query: InvalidatableQuery) => boolean {
	const writes = new Set<string>(change.writes);
	return (query) => {
		const meta = metaOf(query);
		return (
			(meta.reads?.some(
				(entity) =>
					writes.has(entity) &&
					sameRecord(entity, meta.records, change.records),
			) ??
				false) &&
			sameScope(meta.scope, change.scope)
		);
	};
}

/** The records a call names, read from its input by the fields its operation declares in `records`. */
export function recordsOf(
	fields: Readonly<Record<string, string>>,
	input: unknown,
): RecordsOfCall {
	if (typeof input !== "object" || input === null) return {};
	return Object.fromEntries(
		Object.entries(fields).map(([entity, field]) => [
			entity,
			Reflect.get(input, field),
		]),
	);
}

/** Refreshes every cached query a change meets, for a change the client learned of outside a mutation (a live event), with the records it names when it changed only those; resolves once the active ones have refetched. */
export function invalidateForWrites(
	queryClient: InvalidatableQueryClient,
	writes: readonly EntityName[],
	scope?: ScopeOfCall | null,
	records?: RecordsOfCall,
): Promise<void> {
	return queryClient.invalidateQueries({
		predicate: readsMeet({ writes, scope, records }),
	});
}
