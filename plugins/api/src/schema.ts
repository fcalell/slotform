import { z } from "zod";

export type { ZodObject, ZodRawShape, ZodType } from "zod";
export { z } from "zod";

/** Rows a mutation acts on, as a Table's `choose` hands them over: the ids ticked, or every row a window read's query matches but the ids unticked, with the `membership` that read answered with when they were reviewed. */
export type Selector<Q = unknown> =
	| { ids: string[] }
	| { query: Q; except: string[]; membership: string };

/** The schema of a `Selector` over a read's query: `selector(listQuery)`, the object schema the list procedure's input extends. */
export function selector<Q extends z.ZodType>(query: Q) {
	return z.union([
		z.object({ ids: z.array(z.string().min(1)) }).strict(),
		z
			.object({
				query,
				except: z.array(z.string().min(1)).default([]),
				membership: z.string().min(1),
			})
			.strict(),
	]);
}

/** How each member of a selection ended once a mutation acted on them: `applied`; `untouched`, never acted on (it had left the selection or the caller's reach, or the act stopped before it); or `unknown`, the act on it failed midway, so it may have changed. A mutation over a selection returns it (`.output(memberReport)`), and a chosen bar's `report` reads it. */
export const memberReport = z.object({
	applied: z.array(z.string()),
	untouched: z.array(z.string()),
	unknown: z.array(z.string()),
});

export type MemberReport = z.infer<typeof memberReport>;

/** A JSON Schema (draft 2020-12) object. */
export type JsonSchema = { type?: string } & Record<string, unknown>;

const UNREPRESENTABLE = new Set([
	"bigint",
	"symbol",
	"undefined",
	"void",
	"nan",
	"map",
	"set",
	"custom",
	"function",
	"promise",
]);

function jsonSchema(schema: z.ZodType, io: "input" | "output"): JsonSchema {
	const { $schema: _, ...json } = z.toJSONSchema(schema, {
		target: "draft-2020-12",
		io,
		unrepresentable: "any",
		override: ({ zodSchema, jsonSchema }) => {
			const type = zodSchema._zod.def.type;
			if (type === "date") {
				jsonSchema.type = "string";
				jsonSchema.format = "date-time";
			} else if (UNREPRESENTABLE.has(type)) {
				throw new Error(`a ${type} has no JSON Schema form`);
			}
		},
	}) as JsonSchema;
	return json;
}

/** A schema as JSON Schema, dates as `date-time` strings; null for none. An input of `undefined` or `void` is no input. Throws, naming the part, when a part has no JSON Schema form. */
export function describeSchema(
	schema: z.ZodType | null,
	io: "input" | "output",
): JsonSchema | null {
	if (schema === null) return null;
	const type = schema._zod.def.type;
	if (io === "input" && (type === "undefined" || type === "void")) return null;
	try {
		return jsonSchema(schema, io);
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		throw new Error(`has an ${io} that cannot be described: ${reason}`);
	}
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
