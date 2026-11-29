import { isPlain } from "./plain.ts";

/** The ids a boundary registers: `{ organizationId }`, and under a project `{ organizationId, projectId }`. */
export type ScopeIds = Readonly<Record<string, string>>;

let registered: { ids: ScopeIds; depth: number } = { ids: {}, depth: 0 };

/** Registers a boundary's ids at its depth. A boundary shallower than the one registered never replaces it: boundaries commit outer first, but StrictMode's development re-run sets their effects up again child first. */
export function registerScope(ids: ScopeIds, depth = 0): void {
	if (depth >= registered.depth) registered = { ids, depth };
}

/** Puts the outer boundary's ids back when a boundary leaves, if its own ids are the ones registered; a boundary that replaced them already (the next route's) keeps its registration. */
export function releaseScope(
	ids: ScopeIds,
	outer: ScopeIds,
	outerDepth: number,
): void {
	if (registered.ids === ids) registered = { ids: outer, depth: outerDepth };
}

export function registeredScope(): ScopeIds {
	return registered.ids;
}

/** The part of `.slotform/schema.ts` the client reads here: each procedure by dotted path with the input key its scope adds (null when it has none). */
export type ScopeSchema = Readonly<
	Record<string, { readonly scope: string | null } | undefined>
>;

/** The input with the scope `key` of `procedure` set from `ids`: only that key, and an id the input names wins (an input key set to `undefined` does not). */
export function mergeScope(
	ids: ScopeIds,
	input: unknown,
	procedure: string,
	key: string | null,
	lenient = false,
): unknown {
	if (key === null) return input;
	if (typeof input === "function") {
		return (...args: unknown[]) =>
			mergeScope(ids, input(...args), procedure, key, lenient);
	}
	if (input !== undefined && !isPlain(input)) return input;
	if ((input as Record<string, unknown> | undefined)?.[key] !== undefined) {
		return input;
	}
	const id = ids[key];
	if (id === undefined) {
		if (lenient) return input;
		throw new Error(
			`${procedure} is scoped to ${key}: render it under a ScopeBoundary that supplies ${key}, or pass ${key}.`,
		);
	}
	return { ...input, [key]: id };
}
