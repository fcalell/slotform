import { SLOTFORM_READS_HEADER, SLOTFORM_WRITES_HEADER } from "./wire.ts";

export interface Register {}

export type EntityName = Register extends {
	entity: infer TEntity extends string;
}
	? TEntity
	: string;

interface EntityEntry {
	reads: string[];
	writes: string[];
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

function declaredReads(
	meta: Record<string, unknown> | undefined,
): readonly string[] | undefined {
	const reads = meta?.reads;
	return Array.isArray(reads) &&
		reads.every((entity) => typeof entity === "string")
		? reads
		: undefined;
}

function splitHeaderValue(value: string): string[] {
	return value
		.split(",")
		.map((entity) => entity.trim())
		.filter((entity) => entity.length > 0);
}

function pathKeyFromOperationKey(
	key: readonly unknown[] | undefined,
): string | undefined {
	if (!key) return undefined;
	const path = key[0];
	if (!Array.isArray(path) || !path.every((seg) => typeof seg === "string")) {
		return undefined;
	}
	return (path as string[]).join("/");
}

const entries = new Map<string, EntityEntry>();

/** Parses `x-slotform-reads` / `x-slotform-writes` off `headers` for `pathKey`. An absent header leaves that side untouched. */
export function captureEntityHeaders(pathKey: string, headers: Headers): void {
	const reads = headers.get(SLOTFORM_READS_HEADER);
	const writes = headers.get(SLOTFORM_WRITES_HEADER);
	if (reads === null && writes === null) return;

	const entry = entries.get(pathKey) ?? { reads: [], writes: [] };
	if (reads !== null) entry.reads = splitHeaderValue(reads);
	if (writes !== null) entry.writes = splitHeaderValue(writes);
	entries.set(pathKey, entry);
}

/** Whether a query's recorded or declared (`meta.reads`) reads meet `writes`. */
export function readsMeet(
	writes: readonly string[],
): (query: InvalidatableQuery) => boolean {
	const writeSet = new Set<string>(writes);
	return (query) => {
		const pathKey = pathKeyFromOperationKey(query.queryKey);
		const reads =
			declaredReads(query.meta) ??
			(pathKey ? entries.get(pathKey)?.reads : undefined);
		return reads?.some((entity) => writeSet.has(entity)) ?? false;
	};
}

/** Invalidates every cached query whose reads meet `writes`; resolves once the active ones have refetched. */
export function invalidateForWrites(
	queryClient: InvalidatableQueryClient,
	writes: readonly EntityName[],
): Promise<void> {
	return queryClient.invalidateQueries({ predicate: readsMeet(writes) });
}

/** The writes recorded for `mutationKey`'s procedure from its last response; none when nothing was recorded. */
export function recordedWrites(
	mutationKey: readonly unknown[] | undefined,
): readonly string[] {
	const pathKey = pathKeyFromOperationKey(mutationKey);
	return (pathKey ? entries.get(pathKey)?.writes : undefined) ?? [];
}
