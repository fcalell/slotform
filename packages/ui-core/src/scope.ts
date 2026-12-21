import { isPlain } from "./plain.ts";

/** The ids a boundary registers: `{ organizationId }`, and under a project `{ organizationId, projectId }`. */
export type ScopeIds = Readonly<Record<string, string>>;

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
			`${procedure} is scoped to ${key}: pass ${key}, or make the call on useScoped(api) under a ScopeBoundary that supplies ${key}.`,
		);
	}
	return { ...input, [key]: id };
}
