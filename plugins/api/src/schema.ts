import { z } from "zod";

export type { ZodObject, ZodRawShape, ZodType } from "zod";
export { z } from "zod";

/** Every row a query matches but the ids unticked, as they were reviewed: `snapshot` is what the mutation's selection read (`selects`) answered with for that query. */
export interface QuerySelection<Q = unknown> {
	query: Q;
	except: string[];
	snapshot: string;
}

/** Rows a mutation acts on: the ids ticked, or a `QuerySelection`. */
export type Selector<Q = unknown> = { ids: string[] } | QuerySelection<Q>;

/** Rows of a versioned record a mutation acts on: the ids ticked with the revision of each the caller read, or a `QuerySelection`, whose snapshot already covers every revision. */
export type VersionedSelector<Q = unknown> =
	{ ids: string[]; revisions: Record<string, string> } | QuerySelection<Q>;

function idSet() {
	return z
		.array(z.string().min(1))
		.refine((ids) => new Set(ids).size === ids.length, "Name each id once");
}

function querySelection<Q extends z.ZodType>(query: Q) {
	return z
		.object({
			query,
			except: idSet().default([]),
			snapshot: z.string().min(1),
		})
		.strict();
}

/** The schema of a `Selector` over a read's filter: `selector(filter)`, the object schema the list and the selection read extend. */
export function selector<Q extends z.ZodType>(query: Q) {
	return z.union([z.object({ ids: idSet() }).strict(), querySelection(query)]);
}

/** The schema of a `VersionedSelector` over a read's filter: each id ticked needs its expected revision. */
export function versionedSelector<Q extends z.ZodType>(query: Q) {
	return z.union([
		z
			.object({
				ids: idSet(),
				revisions: z.record(z.string(), z.string().min(1)),
			})
			.strict()
			.refine(
				({ ids, revisions }) =>
					Object.keys(revisions).length === ids.length &&
					ids.every((id) => Object.hasOwn(revisions, id)),
				{
					path: ["revisions"],
					message: "Give the revision of each id, and of no other",
				},
			),
		querySelection(query),
	]);
}

/** What a selection read (a query declaring `selects`) answers: how many rows the named mutation may act on now, and the `snapshot` a `QuerySelection` over them carries. */
export const eligible = z.object({
	count: z.number().int().min(0),
	snapshot: z.string(),
});

export type Eligible = z.infer<typeof eligible>;

/** How each member of a selection ended once a mutation acted on them: `applied`; `untouched`, never acted on (it changed or left the caller's reach before the act, or the act stopped before it); or `unknown`, the act on it failed midway, so it may have changed. A mutation over a selection returns it (`.output(memberReport)`), and a chosen bar's `report` reads it. */
export const memberReport = z.object({
	applied: z.array(z.string()),
	untouched: z.array(z.string()),
	unknown: z.array(z.string()),
});

export type MemberReport = z.infer<typeof memberReport>;

/** A JSON Schema (draft 2020-12) object. */
export type JsonSchema = { type?: string } & Record<string, unknown>;

function pathOf(path: readonly (string | number)[]): string {
	const named: string[] = [];
	for (let at = 0; at < path.length; at += 1) {
		const segment = path[at];
		if (segment === "properties") {
			at += 1;
			named.push(String(path[at]));
		} else if (segment === "items") {
			named.push("[]");
		} else if (segment === "additionalProperties") {
			named.push("*");
		} else if (typeof segment === "number") {
			named.push(`(${segment + 1})`);
		}
	}
	return named.join(".");
}

const DATE_TIME = { type: "string", format: "date-time" } as const;

/** A schema as JSON Schema, dates as `date-time` strings; null for none. An input of `undefined` or `void` is no input. Throws, naming the path, when a part has no JSON Schema form. */
export function describeSchema(
	schema: z.ZodType | null,
	io: "input" | "output",
): JsonSchema | null {
	if (schema === null) return null;
	const type = schema._zod.def.type;
	if (io === "input" && (type === "undefined" || type === "void")) return null;
	const { $schema: _, ...json } = z.toJSONSchema(schema, {
		target: "draft-2020-12",
		io,
		unrepresentable: ({ zodSchema, path, message }) => {
			if (zodSchema._zod.def.type === "date") return { ...DATE_TIME };
			const at = pathOf(path);
			throw new Error(
				`has an ${io} that cannot be described${at ? ` at \`${at}\`` : ""}: ${message}`,
			);
		},
	}) as JsonSchema;
	return json;
}

/** An input's JSON Schema as an object, as an MCP tool or a CLI command takes its arguments: no input is the empty object. Throws when the input is not an object. */
export function inputJsonSchema(described: JsonSchema | null): JsonSchema {
	if (described === null) return { type: "object" };
	const union = described.anyOf ?? described.oneOf;
	const isObject = (part: unknown) =>
		typeof part === "object" &&
		part !== null &&
		(part as JsonSchema).type === "object";
	if (described.type === "object") return described;
	if (Array.isArray(union) && union.every(isObject)) {
		return { type: "object", ...described };
	}
	throw new Error("its input is not an object or a union of objects");
}

/** A described schema placed inside another at the JSON pointer `at`: its own references keep pointing into it. */
export function embedded(described: JsonSchema, at: string): JsonSchema {
	const moved = (value: unknown): unknown => {
		if (Array.isArray(value)) return value.map(moved);
		if (typeof value !== "object" || value === null) return value;
		return Object.fromEntries(
			Object.entries(value).map(([key, child]) => [
				key,
				key === "$ref" && typeof child === "string" && child.startsWith("#")
					? `#${at}${child.slice(1)}`
					: moved(child),
			]),
		);
	};
	return moved(described) as JsonSchema;
}

type Decode = (value: unknown) => unknown | Promise<unknown>;

const RFC_3339 =
	/^\d{4}-\d{2}-\d{2}[Tt]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[Zz]|[+-]\d{2}:\d{2})$/;

const decodeDate: Decode = (value) => {
	if (typeof value !== "string" || !RFC_3339.test(value)) return value;
	const date = new Date(value.toUpperCase());
	return Number.isNaN(date.getTime()) ? value : date;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null) return false;
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

function childrenOf(schema: z.ZodType): z.ZodType[] {
	const def = schema._zod.def as unknown as Record<string, unknown>;
	const found: unknown[] = [];
	switch (def.type) {
		case "object":
			found.push(...Object.values(def.shape as object), def.catchall);
			break;
		case "array":
			found.push(def.element);
			break;
		case "union":
			found.push(...(def.options as unknown[]));
			break;
		case "pipe":
			found.push(def.in);
			break;
		case "record":
			found.push(def.valueType);
			break;
		case "tuple":
			found.push(...(def.items as unknown[]), def.rest);
			break;
		case "intersection":
			found.push(def.left, def.right);
			break;
		case "lazy":
			found.push((def.getter as () => unknown)());
			break;
		default:
			found.push(def.innerType);
	}
	return found.filter(
		(child): child is z.ZodType => child !== undefined && child !== null,
	);
}

function holdsDate(schema: z.ZodType, seen = new Set<z.ZodType>()): boolean {
	if (seen.has(schema)) return false;
	seen.add(schema);
	return (
		schema._zod.def.type === "date" ||
		childrenOf(schema).some((child) => holdsDate(child, seen))
	);
}

async function entriesDecoded(
	value: Record<string, unknown>,
	decodeOf: (key: string) => Decode | undefined,
): Promise<Record<string, unknown>> {
	const out: Record<string, unknown> = {};
	for (const [key, child] of Object.entries(value)) {
		const decode = decodeOf(key);
		Object.defineProperty(out, key, {
			value: decode ? await decode(child) : child,
			enumerable: true,
			configurable: true,
			writable: true,
		});
	}
	return out;
}

const decoders = new WeakMap<z.ZodType, Decode | null>();

function decoderOf(schema: z.ZodType): Decode | null {
	const known = decoders.get(schema);
	if (known !== undefined) return known;
	if (!holdsDate(schema)) {
		decoders.set(schema, null);
		return null;
	}
	let made: Decode | undefined;
	decoders.set(schema, (value) => made?.(value) ?? value);
	made = datesIn(schema);
	decoders.set(schema, made);
	return made;
}

function datesIn(schema: z.ZodType): Decode {
	const def = schema._zod.def as unknown as Record<string, unknown>;
	const optional = (child: unknown): Decode | undefined =>
		child ? (decoderOf(child as z.ZodType) ?? undefined) : undefined;
	switch (def.type) {
		case "date":
			return decodeDate;
		case "object": {
			const shape = def.shape as Record<string, z.ZodType>;
			return (value) =>
				isPlainObject(value)
					? entriesDecoded(value, (key) =>
							optional(Object.hasOwn(shape, key) ? shape[key] : def.catchall),
						)
					: value;
		}
		case "record":
			return (value) =>
				isPlainObject(value)
					? entriesDecoded(value, () => optional(def.valueType))
					: value;
		case "array":
			return (value) =>
				Array.isArray(value)
					? Promise.all(
							value.map((item) => optional(def.element)?.(item) ?? item),
						)
					: value;
		case "tuple": {
			const items = def.items as unknown[];
			return (value) =>
				Array.isArray(value)
					? Promise.all(
							value.map(
								(item, at) => optional(items[at] ?? def.rest)?.(item) ?? item,
							),
						)
					: value;
		}
		case "union": {
			const options = def.options as z.ZodType[];
			const key = def.discriminator as string | undefined;
			return async (value) => {
				const named =
					key !== undefined && isPlainObject(value)
						? options.filter((option) => {
								const own = (option as z.ZodObject).shape?.[key] as
									| z.ZodType
									| undefined;
								return own === undefined || own.safeParse(value[key]).success;
							})
						: options;
				let first: unknown;
				for (const option of named) {
					const decoded = (await decoderOf(option)?.(value)) ?? value;
					if ((await option.safeParseAsync(decoded)).success) return decoded;
					first ??= decoded;
				}
				return first ?? value;
			};
		}
		default: {
			const inner = childrenOf(schema)
				.map(decoderOf)
				.filter((decode): decode is Decode => decode !== null);
			return async (value) => {
				let decoded = value;
				for (const decode of inner) decoded = await decode(decoded);
				return decoded;
			};
		}
	}
}

/** An input as an adapter carried it, with each `date-time` string standing where the schema takes a date read as that date. A value the schema refuses is left for it to refuse. */
export async function decodeInput(
	schema: z.ZodType,
	value: unknown,
): Promise<unknown> {
	return (await decoderOf(schema)?.(value)) ?? value;
}
