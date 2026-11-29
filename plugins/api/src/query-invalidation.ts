import { SLOTFORM_READS_HEADER, SLOTFORM_WRITES_HEADER } from "./wire.ts";

// biome-ignore lint/suspicious/noEmptyInterface: an interface so `.slotform/procedure.ts` can merge into it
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

export interface InvalidatableQueryClient {
	invalidateQueries(filters: {
		predicate: (query: {
			queryKey: readonly unknown[];
			meta?: Record<string, unknown> | undefined;
		}) => boolean;
	}): unknown;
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

/** Invalidates every cached query whose recorded or declared (`meta.reads`) reads intersect `writes`. */
export function invalidateForWrites(
	queryClient: InvalidatableQueryClient,
	writes: readonly EntityName[],
): void {
	if (writes.length === 0) return;
	const writeSet = new Set<string>(writes);

	queryClient.invalidateQueries({
		predicate: (query) => {
			const pathKey = pathKeyFromOperationKey(query.queryKey);
			const reads =
				declaredReads(query.meta) ??
				(pathKey ? entries.get(pathKey)?.reads : undefined);
			return reads?.some((entity) => writeSet.has(entity)) ?? false;
		},
	});
}

/** Looks up the writes recorded for `mutationKey`'s pathKey and invalidates for them. No-op when nothing was recorded. */
export function handleMutationSuccess(
	queryClient: InvalidatableQueryClient,
	mutationKey: readonly unknown[] | undefined,
): void {
	const pathKey = pathKeyFromOperationKey(mutationKey);
	if (!pathKey) return;
	const writes = entries.get(pathKey)?.writes;
	if (!writes || writes.length === 0) return;
	invalidateForWrites(queryClient, writes);
}
