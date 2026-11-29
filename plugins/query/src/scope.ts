import {
	mergeScope,
	registeredScope,
	type ScopeIds,
	type ScopeSchema,
} from "@slotform/ui-core/scope";
import { READ_KEYS } from "./read-keys.ts";

const KEYS = new Set([
	"key",
	"queryKey",
	"infiniteKey",
	"experimental_streamedKey",
	"experimental_liveKey",
]);
const OPTIONS = new Set([
	"queryOptions",
	"infiniteOptions",
	"experimental_streamedOptions",
	"experimental_liveOptions",
]);
const FIRST_INPUT = new Set<string>(["call", ...READ_KEYS]);

type Fn = (...args: unknown[]) => unknown;

/**
 * oRPC's query utils with the scope key of each scoped procedure (`schema`) set from the registered scope.
 */
export function withScope<U extends object>(target: U, schema: ScopeSchema): U {
	return layer(target, registeredScope, schema, [], false);
}

function layer<U extends object>(
	target: U,
	ids: () => ScopeIds,
	schema: ScopeSchema,
	path: readonly string[],
	lenient: boolean,
): U {
	return new Proxy(target, {
		get(_, key) {
			const value: unknown = Reflect.get(target, key);
			if (typeof key !== "string") return value;
			const own = [...path, key];
			if (typeof value === "function") {
				const method = methodOf(key, value as Fn, ids, schema, path, lenient);
				if (method) {
					const child = layer(value, ids, schema, own, lenient);
					return new Proxy(method, { get: (_, k) => Reflect.get(child, k) });
				}
			}
			return value !== null &&
				(typeof value === "object" || typeof value === "function")
				? layer(value, ids, schema, own, lenient)
				: value;
		},
	});
}

function methodOf(
	key: string,
	value: Fn,
	ids: () => ScopeIds,
	schema: ScopeSchema,
	path: readonly string[],
	lenient: boolean,
): Fn | undefined {
	const procedure = path.join(".");
	const merge = (input: unknown) =>
		mergeScope(
			ids(),
			input,
			procedure,
			schema[procedure]?.scope ?? null,
			lenient,
		);
	if (KEYS.has(key)) {
		return (options, ...rest) =>
			value(
				options && typeof options === "object" && "input" in options
					? { ...options, input: merge(options.input) }
					: options,
				...rest,
			);
	}
	if (OPTIONS.has(key)) {
		return (options, ...rest) =>
			value(
				{
					...(options as object | undefined),
					input: merge((options as { input?: unknown })?.input),
				},
				...rest,
			);
	}
	if (FIRST_INPUT.has(key)) {
		return (input, ...rest) => value(merge(input), ...rest);
	}
	if (key === "mutationOptions") {
		return (...args) => {
			const built = value(...args) as { mutationFn: Fn };
			return {
				...built,
				mutationFn: (input: unknown, ...rest: unknown[]) =>
					built.mutationFn(merge(input), ...rest),
			};
		};
	}
	return undefined;
}

/** The utils with `scope` fixed, for a call made outside any boundary: a route `loader` runs before the boundary renders, so it names the ids it resolved. */
export function scoped<U extends object>(
	utils: U,
	scope: ScopeIds,
	schema: ScopeSchema,
): U {
	return layer(utils, () => scope, schema, [], true);
}
