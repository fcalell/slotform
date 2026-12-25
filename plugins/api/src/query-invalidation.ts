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

/** What a cached query declares about itself in `meta`: the resources its operation reads, the records of them its call names, the scope its call was made in and, where the app speaks to several at once, the installation it was asked of. */
export interface ReadsMeta {
	readonly reads?: readonly string[];
	readonly records?: RecordsOfCall;
	readonly scope?: ScopeOfCall | null;
	readonly installation?: string | undefined;
}

/** A committed change: the resources its operation declares it writes, the records of them it names, the scope it was made in and the installation it was made on. */
export interface Change {
	readonly writes: readonly EntityName[];
	readonly records?: RecordsOfCall;
	readonly scope?: ScopeOfCall | null;
	readonly installation?: string | undefined;
}

export interface InvalidatableQuery {
	queryKey: readonly unknown[];
	meta?: Record<string, unknown> | undefined;
	state: { fetchStatus: "fetching" | "paused" | "idle" };
}

interface QueryFilter {
	predicate: (query: InvalidatableQuery) => boolean;
}

export interface InvalidatableQueryClient {
	invalidateQueries(
		filters: QueryFilter,
		options?: { cancelRefetch?: boolean },
	): Promise<void>;
	refetchQueries(
		filters: QueryFilter,
		options?: { cancelRefetch?: boolean },
	): Promise<void>;
	getQueryCache(): { findAll(filters: QueryFilter): InvalidatableQuery[] };
}

function metaOf(query: InvalidatableQuery): ReadsMeta {
	return (query.meta ?? {}) as ReadsMeta;
}

function sameScope(
	read: ScopeOfCall | null | undefined,
	change: ScopeOfCall | null | undefined,
): boolean {
	if (!read || !change || read.key !== change.key) return true;
	if (read.id === undefined || change.id === undefined) return true;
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

/** Whether a change meets a query: the query reads a resource the change writes, so a list of it gains a record its filter now matches; where both name one record of that resource, only the same record; a query asked in another id of the change's own scope, or of another installation, is not met. */
export function readsMeet(
	change: Change,
): (query: InvalidatableQuery) => boolean {
	const writes = new Set<string>(change.writes);
	return (query) => {
		const meta = metaOf(query);
		return (
			meta.installation === change.installation &&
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

const KEEP = { cancelRefetch: false };

const followUps = new WeakMap<InvalidatableQuery, Promise<void>>();

function followUp(
	queryClient: InvalidatableQueryClient,
	query: InvalidatableQuery,
): Promise<void> {
	const pending = followUps.get(query);
	if (pending) return pending;
	const only = { predicate: (q: InvalidatableQuery) => q === query };
	const next = queryClient.refetchQueries(only, KEEP).then(() => {
		followUps.delete(query);
		return queryClient.invalidateQueries(only, KEEP);
	});
	followUps.set(query, next);
	return next;
}

/** Refreshes every cached query a change meets, for a change the client learned of outside a mutation (a live event), with the records it names when it changed only those, and the installation that told it where the app speaks to several; resolves once the active ones have refetched. A query already fetching keeps that fetch and refetches once after it, however many changes meet it meanwhile, so a burst of changes never starves a read nor holds a mutation's refresh open. */
export function invalidateForWrites(
	queryClient: InvalidatableQueryClient,
	change: Change,
): Promise<void> {
	const met = queryClient
		.getQueryCache()
		.findAll({ predicate: readsMeet(change) });
	const fetching = met.filter(
		(query) => query.state.fetchStatus === "fetching",
	);
	const idle = new Set(met.filter((query) => !fetching.includes(query)));
	return Promise.all([
		queryClient.invalidateQueries({ predicate: (query) => idle.has(query) }),
		...fetching.map((query) => followUp(queryClient, query)),
	]).then(() => undefined);
}
