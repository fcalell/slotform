import type {
	ChangeKind,
	Decision,
	Option,
	OptionGroup,
	PickedFile,
	Run,
	Runs,
} from "./descriptors.ts";
import { groupsOf, isGrouped, type PickOptions } from "./pick.ts";
import { stable } from "./plain.ts";
import type { Datum } from "./read.ts";
import { filled, type Words } from "./tokens.ts";

/** The subset of JSON Schema (draft 2020-12) a procedure's input is made of. */
export interface JsonSchema {
	type?: string | readonly string[];
	format?: string;
	/** `base64` marks a string that carries bytes. */
	contentEncoding?: string;
	/** A credential: taken and never read back. */
	writeOnly?: boolean;
	/** A string's length bounds; equal, they are a fixed length (a one-time code's digits). */
	minLength?: number;
	maxLength?: number;
	/** A number's bounds, inclusive, and exclusive (zod `.gt()`, `.positive()`). */
	minimum?: number;
	maximum?: number;
	exclusiveMinimum?: number;
	exclusiveMaximum?: number;
	/** What a string matches, an ECMA-262 pattern (zod emits one beside every format but `uri` and `jwt`). */
	pattern?: string;
	/** A list's fewest items. */
	minItems?: number;
	enum?: readonly unknown[];
	const?: unknown;
	anyOf?: readonly JsonSchema[];
	oneOf?: readonly JsonSchema[];
	items?: JsonSchema;
	properties?: Readonly<Record<string, JsonSchema>>;
	required?: readonly string[];
	default?: unknown;
}

/** One procedure as `.slotform/schema.ts` holds it. */
export interface ProcedureSchema {
	readonly input: JsonSchema | null;
	readonly kind: "query" | "mutation";
	/** The input key the procedure's scope adds, or null. */
	readonly scope: string | null;
	/** The records the call names, each entity by the input field that holds its id. */
	readonly records: Readonly<Record<string, string>>;
	/** The input field that carries the revision of the record the caller read, or null. */
	readonly revisionField: string | null;
}

declare const io: unique symbol;

/** A mutation as the client binds it, `api.requests.submit.mutation()`: what `useMutation` sends and a `Form` submits and reads its schema from. Its options belong to the binding. */
export interface Mutation<I = never, O = unknown> {
	readonly kind: "mutation";
	/** The operation's dotted name. */
	readonly path: string;
	readonly options: object;
	readonly [io]?: (input: I) => O;
}

/** A mutation bound to its input for an act's `send`: `sent(api.keys.revoke.mutation(), { id })`. */
export function sent<M extends Mutation>(
	mutation: M,
	...input: M extends Mutation<infer I, unknown>
		? undefined extends I
			? [input?: I]
			: [input: I]
		: never
): { readonly mutation: M; readonly input: unknown } {
	return { mutation, input: input[0] };
}

/** What the mutation takes. */
export type InputOf<M extends Mutation> =
	M extends Mutation<infer I, unknown> ? NonNullable<I> : never;

/** What the mutation answers. */
export type OutputOf<M extends Mutation> =
	M extends Mutation<never, infer O> ? O : never;

/** What a field draws: a line of text (in the mono with the `mono` hint), a number, a date (a `date-time` is sent as a `Date`), a switch, a pick of one value, a pick of several, the prose and source hints' text areas, the one-time code boxes, the masked line, the file pick, a list as a line per item, or an object as json source. */
export type Control =
	| "text"
	| "mono"
	| "number"
	| "date"
	| "switch"
	| "pick"
	| "several"
	| "prose"
	| "source"
	| "code"
	| "secret"
	| "file"
	| "lines"
	| "json";

/** A type a `lines` field's item can have. */
export type LineKind = "string" | "number" | "integer" | "boolean" | "null";

/** A field as its schema entry and its hint derive it. */
export interface Derived {
	control: Control;
	/** Not optional and not nullable: an empty field blocks the submit. */
	required: boolean;
	/** The empty field is sent as `null`. */
	nullable: boolean;
	/** The values an enum (or an array of one) allows; none where the field's spec lists the choices (a list of strings with `options`). */
	values: readonly string[] | undefined;
	/** What the schema says the field holds when the input has none. */
	fallback: unknown;
	/** The date is sent as a `Date` (a `date-time`), not the string typed. */
	instant: boolean;
	/** The picked file is sent as base64 (the schema's `contentEncoding`), not as text. */
	base64: boolean;
	/** The types a `lines` field's items take, as the schema's `items` says them. */
	kinds: readonly LineKind[] | undefined;
	/** A pick of several's fewest picks, the schema's `minItems`: with none, no pick is a value the procedure takes (an empty list). */
	fewest: number;
	/** What the schema asks of a string or a number the field sends, checked before the send. */
	checks: Checks;
}

/** The schema's constraints on a value a field sends as typed: a string's length, pattern and format, a number's bounds. */
export type Checks = Pick<
	JsonSchema,
	| "type"
	| "minLength"
	| "maxLength"
	| "minimum"
	| "maximum"
	| "exclusiveMinimum"
	| "exclusiveMaximum"
	| "pattern"
	| "format"
>;

/** What the schema cannot say about a field: the hint a mono line, a text area, the code boxes, a date, a file pick, lines or json adds, or how a pick draws its choices (`list`, `segments`). */
export type Hint =
	| "list"
	| "segments"
	| "mono"
	| "prose"
	| "source"
	| "code"
	| "secret"
	| "date"
	| "file"
	| "lines"
	| "json";

type Item<V> = NonNullable<V> extends readonly (infer E)[] ? E : NonNullable<V>;

type StringKey<I> = {
	[K in keyof I]-?: NonNullable<I[K]> extends string ? K : never;
}[keyof I];

/** One choice of a form's pick: an option whose `value` is the value the field sends (a string, a number, an object). */
export type FieldOption<T> = Omit<Option, "value"> & { value: T };

/** A form's choices under a group label. */
export type FieldOptionGroup<T> = Omit<OptionGroup, "options"> & {
	options: readonly FieldOption<T>[];
};

/** A form field's choices, flat or under group labels. */
export type FieldOptions<T> =
	readonly FieldOption<T>[] | readonly FieldOptionGroup<T>[];

interface FieldBase<I, D> {
	/** The field's name, over its control (a short phrase; wraps). */
	label: string;
	/** Under the label (a sentence; wraps). The platform widens it to a `Datum`, so a field can say what a read says ("Used by 3 agents"). */
	description?: D;
	/** The field cannot be changed and this is the reason, under its label in the description's place (a sentence; wraps): it reads as its value in words. */
	locked?: string;
	/** The input keys this field's `when` and `options` read, each given or a field before it. They are handed those alone, and a change of one drops this field's value unless the choices at hand still have it. A secret is never one. */
	from?: readonly (keyof I)[];
	/** The server holds a value for this secret, which it never sends back: the box says so beside Replace, and Remove where the field may be empty. */
	saved?: boolean;
	/** The field stands only while this holds of the draft (the input its `from` keys make): off, it is not drawn, blocks nothing and is not sent, and what it held stands again once it is back on. */
	when?: (draft: Partial<I>) => boolean;
	/** What a pick reads while it holds nothing (a short phrase; truncates). */
	empty?: string;
}

/** How one input key draws: its label and what the schema cannot say, the props a field takes following its `control`. */
export type FieldSpec<V = unknown, I = unknown, D = string> = FieldBase<I, D> &
	(
		| {
				/** How a pick draws its choices: `list` the option list (a radio, or a checkbox per option for a pick of several), `segments` the segmented row; a pick of one must always hold a value. */
				control: "list" | "segments";
				/** The labels of an enum's members, or the choices of a field the schema does not enumerate, at hand (never a read or a function of the draft), each option's `value` the value sent. */
				options?: FieldOptions<Item<V>>;
				accept?: never;
				name?: never;
				budget?: never;
		  }
		| {
				/** The file pick: the picked file is read into the string, as text, or as base64 where the schema entry has `contentEncoding: "base64"`. */
				control: "file";
				/** The types the field takes: MIME types or families (`text/csv`, `image/*`) and extensions (`.har`). JSON Schema has no form for it, so a file field says it. */
				accept: readonly string[];
				/** The input's string key that receives the picked file's name when the file is read (the field's own key holds the content), so an input of `{ file, fileName }` loses neither. */
				name?: StringKey<I>;
				options?: never;
				budget?: never;
		  }
		| {
				/** What the schema cannot say about a string, named as the `Input` that draws it: `mono` (one line in the mono, `Input kind="source"`: a machine name a person types, a path, a host, a flag, an identifier, so it reads as the error under it quotes it), `prose` (many lines), `source` (many lines, mono: `Input kind="prose" source`), `code` (a one-time code's digit boxes, `Input kind="code"`: the schema's `minLength` and `maxLength` are its `length`, so they must be equal or the field throws, and the submit stays blocked until every box is filled), `secret` (a line masked as typed, `Input kind="secret"`: an API key, a token; the field shows no value it was not typed, and a `writeOnly` string is one without saying so: a value the server holds is told by the field's `saved`, and Remove sends the field alone, `null` where the schema takes it, else the empty string), `date` (a day), `lines` (a line per item) or `json` (mono JSON source). */
				control?: Exclude<Hint, "list" | "segments" | "file">;
				/** The choices of a field the schema does not enumerate (a read of records), flat or under group labels, or the labels of an enum's members, at hand, a read, or a function of the draft: a string, a number, an object or a union of objects draws a pick of one, a list of strings or objects a pick of several, each option's `value` the value sent. */
				options?:
					| Datum<FieldOptions<Item<V>>>
					| ((draft: Partial<I>) => Datum<FieldOptions<Item<V>>>);
				accept?: never;
				name?: never;
				/** The words a `prose` or `source` field should keep within: its box counts them against it, in the error ink once over. The server refuses past it. */
				budget?: number;
		  }
	);

type KeyOf<I> = I extends unknown ? keyof I : never;

type ValueAt<I, K extends PropertyKey> = I extends unknown
	? K extends keyof I
		? I[K]
		: never
	: never;

/** An input as one object: a union's every member's keys, each holding any value a member gives it; an object input maps to itself. */
export type MergedInput<I> = { [K in KeyOf<I>]?: ValueAt<I, K> };

/** The fields of a form, keyed by the input's keys (a union's, every member's) in the order they stand. */
export type FormFields<I, D = string> = {
	[K in KeyOf<I>]?: FieldSpec<ValueAt<I, K>, MergedInput<I>, D>;
};

/** One titled run of a form's fields. `E` is the platform's empty state. */
export interface FormGroupOf<I, D = string, E = never> {
	/** The group's name, on its band (a short phrase; wraps). */
	title: string;
	/** Under the title (a sentence; wraps). */
	description?: string;
	/** The group's fields, keyed by the input's keys in the order they stand. */
	fields: FormFields<I, D>;
	/** The group's fields' first values, in place of the form's `values`. A selection is the group's frame read: its fields paint while it waits, and its failure or a missing record stands in their place. */
	values?: Datum<Partial<I>>;
	/** The fields' sentence when the group's `values` selection is empty. */
	empty?: E;
}

/** What the caller must be allowed to do for a form to submit: an ability's action and subject (`["create", "request"]`), checked in the registered scope's organization. */
export type Can = readonly [action: string, subject: string];

/** The submit act's words and what follows it. */
export interface FormSubmit {
	/** The act's text (default "Save"). */
	label?: string;
	/** What the toast says once the procedure resolves (a sentence). */
	done?: string;
	/** The route the form goes to once the procedure resolves. */
	to?: string;
	/** The question the submit asks first, over the input as it stands. */
	confirm?: Decision;
	/** The bar's filled act draws destructive (a form that rejects, abandons or closes something). */
	destructive?: boolean;
}

const members = (schema: JsonSchema) => schema.anyOf ?? schema.oneOf;

const isObject = (schema: JsonSchema) => schema.type === "object";

const isObjects = (schema: JsonSchema) =>
	isObject(schema) || (members(schema)?.every(isObject) ?? false);

/** A procedure's input as a form draws it, as `formInput` makes it. */
export interface FormInput {
	/** The input as one object. */
	schema: JsonSchema;
	/** Each key only some of a union's members have: the key that tells the members apart (`by`) and the values of it the key stands under. */
	only: ReadonlyMap<string, { by: string; values: readonly string[] }>;
}

interface Tagged {
	member: JsonSchema;
	tag: string;
}

function tagOf(entry: JsonSchema | undefined): string | undefined {
	const value =
		entry?.const ?? (entry?.enum?.length === 1 ? entry.enum[0] : undefined);
	return typeof value === "string" ? value : undefined;
}

function taggedBy(
	union: readonly JsonSchema[],
	key: string,
): readonly Tagged[] | undefined {
	const tagged = union.flatMap((member) => {
		const tag = member.required?.includes(key)
			? tagOf(member.properties?.[key])
			: undefined;
		return tag === undefined ? [] : [{ member, tag }];
	});
	return new Set(tagged.map((one) => one.tag)).size === union.length
		? tagged
		: undefined;
}

/** A procedure's input as one object: an object as it is, or a union of objects told apart by one key (every member requires it, each with a distinct string `const`) merged, that key an enum of the members' values, every other key the entry its members agree on, required where each member that has it requires it; a key only some members have is listed in `only`. */
export function formInput(input: JsonSchema): FormInput {
	const union = members(input);
	if (!union) return { schema: input, only: new Map() };
	const found = (union[0]?.required ?? []).flatMap((key) => {
		const tagged = taggedBy(union, key);
		return tagged ? [{ by: key, tagged }] : [];
	})[0];
	if (!found) {
		throw new Error("is a union with no key that tells its members apart");
	}
	const { by, tagged } = found;
	const merged = new Map<
		string,
		{ entry: JsonSchema; values: string[]; required: boolean }
	>();
	for (const { member, tag } of tagged) {
		for (const [key, entry] of Object.entries(member.properties ?? {})) {
			const required = member.required?.includes(key) ?? false;
			const seen = merged.get(key);
			if (!seen) {
				merged.set(key, { entry, values: [tag], required });
				continue;
			}
			if (key !== by && stable(seen.entry) !== stable(entry)) {
				throw new Error(`is a union whose members disagree on "${key}"`);
			}
			seen.values.push(tag);
			seen.required &&= required;
		}
	}
	const all = tagged.map((one) => one.tag);
	const keys = [...merged];
	return {
		schema: {
			type: "object",
			properties: Object.fromEntries(
				keys.map(([key, one]) => [
					key,
					key === by ? { type: "string", enum: all } : one.entry,
				]),
			),
			required: keys.filter(([, one]) => one.required).map(([key]) => key),
		},
		only: new Map(
			keys
				.filter(([, one]) => one.values.length < all.length)
				.map(([key, one]) => [key, { by, values: one.values }]),
		),
	};
}

/** Whether the key stands under the draft: a key only some of a union's members have stands while the draft's discriminator holds one of their values. */
export function standsUnder(
	input: FormInput,
	key: string,
	draft: Readonly<Record<string, unknown>>,
): boolean {
	const only = input.only.get(key);
	if (!only) return true;
	const tag = draft[only.by];
	return typeof tag === "string" && only.values.includes(tag);
}

function unwrap(schema: JsonSchema): { schema: JsonSchema; nullable: boolean } {
	const type = schema.type;
	if (Array.isArray(type) && type.includes("null")) {
		const rest = type.filter((one) => one !== "null");
		return {
			schema: { ...schema, type: rest.length === 1 ? rest[0] : rest },
			nullable: true,
		};
	}
	const union = members(schema);
	if (!union) return { schema, nullable: false };
	const kept = union.filter((one) => one.type !== "null");
	const nullable = kept.length < union.length;
	if (kept.length === 1 && kept[0]) {
		const inner = unwrap(kept[0]);
		return { schema: inner.schema, nullable: nullable || inner.nullable };
	}
	if (kept.every((one) => one.const !== undefined || one.enum)) {
		return {
			schema: {
				type: "string",
				enum: kept.flatMap((one) => (one.enum ? [...one.enum] : [one.const])),
			},
			nullable,
		};
	}
	if (kept.every(isObject)) return { schema: { anyOf: kept }, nullable };
	throw new Error("it is a union the form cannot draw");
}

const LINE_KINDS: Record<LineKind, true> = {
	string: true,
	number: true,
	integer: true,
	boolean: true,
	null: true,
};

const isLineKind = (kind: string): kind is LineKind =>
	Object.hasOwn(LINE_KINDS, kind);

function kindsOf(schema: JsonSchema | undefined): LineKind[] | undefined {
	if (!schema) return undefined;
	const union = members(schema);
	const own = schema.type === undefined ? [] : [schema.type].flat();
	const all = [...own, ...(union ?? []).flatMap((one) => kindsOf(one) ?? [""])];
	if (all.length === 0 || !all.every(isLineKind)) return undefined;
	return all;
}

function isJson(schema: JsonSchema): boolean {
	if (isObject(schema)) return true;
	if (schema.type === "array") {
		return schema.items !== undefined && isObject(unwrap(schema.items).schema);
	}
	return (
		schema.type === undefined &&
		schema.enum === undefined &&
		schema.const === undefined &&
		members(schema) === undefined
	);
}

const strings = (values: readonly unknown[]): readonly string[] => {
	if (!values.every((value) => typeof value === "string")) {
		throw new Error("it is an enum of something other than strings");
	}
	return values;
};

/** Derives the field `key` of an input schema. */
export function derive(
	input: JsonSchema,
	key: string,
	hint: Hint | undefined,
	listed = false,
): Derived {
	const field = deriveField(
		input,
		key,
		isChoice(hint) ? undefined : hint,
		listed,
	);
	const holds = field.control === "pick" || field.control === "switch";
	const derived =
		holds && !field.nullable && field.fallback !== undefined
			? { ...field, required: true }
			: field;
	if (isChoice(hint)) fitsChoice(derived, hint);
	return derived;
}

function isChoice(hint: Hint | undefined): hint is "list" | "segments" {
	return hint === "list" || hint === "segments";
}

function fitsChoice(derived: Derived, hint: "list" | "segments"): void {
	if (derived.control === "pick" && derived.required) return;
	if (hint === "list" && derived.control === "several") return;
	throw new Error(
		hint === "list"
			? "is a list field whose schema is not a pick of several or a pick of one that always holds a value"
			: "is a segments field whose schema is not a pick of one that always holds a value",
	);
}

function deriveField(
	input: JsonSchema,
	key: string,
	hint: Hint | undefined,
	listed: boolean,
): Derived {
	const entry = input.properties?.[key];
	if (!entry) throw new Error(`the procedure's input has no "${key}"`);
	const { schema, nullable } = unwrap(entry);
	const required = (input.required?.includes(key) ?? false) && !nullable;
	const base = {
		required,
		nullable,
		values: undefined,
		instant: false,
		base64: false,
		kinds: undefined,
		fewest: 0,
		fallback: entry.default,
		checks: {
			type: schema.type,
			exclusiveMinimum: schema.exclusiveMinimum,
			exclusiveMaximum: schema.exclusiveMaximum,
			minLength: schema.minLength,
			maxLength: schema.maxLength,
			minimum: schema.minimum,
			maximum: schema.maximum,
			pattern: schema.pattern,
			format: schema.format,
		},
	};
	if (hint === "lines") {
		const kinds = schema.type === "array" ? kindsOf(schema.items) : undefined;
		if (!kinds) {
			throw new Error(
				"is a lines field whose schema is not a list of strings, numbers, booleans or null",
			);
		}
		return { ...base, control: "lines", kinds };
	}
	if (hint === "json") {
		if (!isJson(schema)) {
			throw new Error(
				"is a json field whose schema is not an object, a list of objects or any value",
			);
		}
		return { ...base, control: "json" };
	}
	const typed =
		schema.type === "string" &&
		schema.enum === undefined &&
		schema.const === undefined;
	if (hint !== undefined && !typed) {
		throw new Error(`is a ${hint} field whose schema is not a string`);
	}
	if (schema.const !== undefined && !schema.enum) {
		return {
			...base,
			control: "pick",
			values: strings([schema.const]),
		};
	}
	if (schema.enum) {
		return { ...base, control: "pick", values: strings(schema.enum) };
	}
	const choosable =
		(typed && hint === undefined) ||
		schema.type === "number" ||
		schema.type === "integer" ||
		isObjects(schema);
	if ((entry.writeOnly || schema.writeOnly) && !typed) {
		throw new Error("is write-only and not a string, which no control hides");
	}
	if (listed && choosable) return { ...base, control: "pick" };
	switch (schema.type) {
		case "string":
			if (schema.format === "date-time") {
				if (hint !== undefined && hint !== "date") {
					throw new Error(`is a ${hint} field whose schema is a date-time`);
				}
				return { ...base, control: "date", instant: true };
			}
			if (hint === "mono" || hint === "prose" || hint === "source") {
				return { ...base, control: hint };
			}
			if (hint === "code") {
				if (
					schema.minLength === undefined ||
					schema.minLength !== schema.maxLength
				) {
					throw new Error(
						"is a code field whose schema is not a fixed length (`z.string().length(n)`)",
					);
				}
				return { ...base, control: "code" };
			}
			if (hint === "secret" || entry.writeOnly || schema.writeOnly) {
				return { ...base, control: "secret" };
			}
			if (hint === "file") {
				return {
					...base,
					control: "file",
					base64: schema.contentEncoding === "base64",
				};
			}
			return {
				...base,
				control: hint === "date" || schema.format === "date" ? "date" : "text",
			};
		case "number":
		case "integer":
			return { ...base, control: "number" };
		case "boolean":
			return { ...base, control: "switch" };
		case "array": {
			const item = schema.items ? unwrap(schema.items).schema : undefined;
			const fewest = schema.minItems ?? 0;
			if (item?.enum || item?.const !== undefined) {
				return {
					...base,
					control: "several",
					values: strings(item.enum ?? [item.const]),
					fewest,
				};
			}
			if (listed && item && (item.type === "string" || isObjects(item))) {
				return { ...base, control: "several", fewest };
			}
			throw new Error(
				"it is a list the form can only draw as a pick of values (a list of an enum, or of strings or objects with `options`)",
			);
		}
		default:
			throw new Error("it is a shape the form cannot draw");
	}
}

/** The value a control holds: a string, a boolean, a pick's key or a pick of several's keys (the value's JSON, every object's keys in order, so equal values hold one key), or the picked file (`null` once removed). */
export type Held = string | boolean | readonly string[] | PickedFile | null;

const keyed = <T>(option: FieldOption<T>): Option => ({
	...option,
	value: stable(option.value),
});

/** A field's value in words, as a locked form reads it: a pick by its options' labels, a switch on or off, a file by its name, and `undefined` where it holds nothing. */
export function heldWords(
	held: Held | undefined,
	options: PickOptions<string | null>,
	words: Pick<Words, "on" | "off">,
): string | undefined {
	if (held === undefined || held === null || held === "") return undefined;
	if (typeof held === "boolean") return held ? words.on : words.off;
	const labels = new Map(
		groupsOf(options).flatMap((group) =>
			group.options.map((option) => [option.value, option.label] as const),
		),
	);
	if (typeof held === "string") return labels.get(held) ?? held;
	if ("name" in held) return held.name;
	return held.length === 0
		? undefined
		: held.map((one) => labels.get(one) ?? one).join(", ");
}

/** A field's choices as its pick draws them: each option's value its key, as `Held` says. */
export function keyedOptions<T>(options: FieldOptions<T>): PickOptions<string> {
	return isGrouped<FieldOption<T>, FieldOptionGroup<T>>(options)
		? options.map((group) => ({
				label: group.label,
				options: group.options.map(keyed),
			}))
		: options.map(keyed);
}

const day = (date: Date) => date.toISOString().slice(0, 10);

function toHeld(derived: Derived, value: unknown): Held | undefined {
	if (value === undefined) value = derived.fallback;
	if (value === undefined || value === null) return undefined;
	switch (derived.control) {
		case "switch":
			return value === true;
		case "pick":
			return stable(value);
		case "several":
			return Array.isArray(value) ? value.map(stable) : undefined;
		case "date":
			return value instanceof Date ? day(value) : String(value);
		case "file":
			return undefined;
		case "lines":
			return Array.isArray(value) ? value.map(String).join("\n") : undefined;
		case "json":
			return JSON.stringify(value, null, 2);
		default:
			return String(value);
	}
}

/** What a field's control is handed for the input's value (a number as typed, a date as `YYYY-MM-DD`), and where the input has none: for a control that types (text, a number, a date, lines, code, json) the empty string, so its box is controlled from its first render and never flips from uncontrolled once a value lands; for a required pick of several the empty list, the one empty value its key takes. */
export function toShown(derived: Derived, value: unknown): Held | undefined {
	const held = toHeld(derived, value);
	if (held !== undefined) return held;
	switch (derived.control) {
		case "several":
			return derived.required ? [] : undefined;
		case "switch":
		case "pick":
		case "file":
			return undefined;
		default:
			return "";
	}
}

/** Whether the field holds nothing the procedure would take. A pick of several with no pick holds the empty list, unless its schema asks for at least one. */
export function isEmpty(derived: Derived, shown: Held | undefined): boolean {
	if (shown === undefined || shown === null) return true;
	if (derived.control === "several")
		return Array.isArray(shown) && shown.length === 0 && derived.fewest > 0;
	return typeof shown === "string" && shown.trim() === "";
}

/** What an emptied field sends when it commits alone: `null` where nullable, the empty list for a pick of several or lines, the empty string for a control that types a string, and otherwise the key absent where optional (`absent`); a required one has nothing to send (`required`). */
export function emptied(
	derived: Derived,
): { value: unknown } | "absent" | "required" {
	if (derived.nullable) return { value: null };
	if (derived.control === "several" || derived.control === "lines")
		return { value: [] };
	if (
		["text", "mono", "prose", "source", "code", "secret"].includes(
			derived.control,
		)
	)
		return { value: "" };
	return derived.required ? "required" : "absent";
}

function lineOf(
	line: string,
	kinds: readonly LineKind[],
): { value: unknown } | undefined {
	if (kinds.includes("boolean") && (line === "true" || line === "false")) {
		return { value: line === "true" };
	}
	if (kinds.includes("null") && line === "null") return { value: null };
	const number = Number(line);
	if (
		Number.isFinite(number) &&
		(kinds.includes("number") ||
			(kinds.includes("integer") && Number.isInteger(number)))
	) {
		return { value: number };
	}
	return kinds.includes("string") ? { value: line } : undefined;
}

/** The input's value for what the control holds; `invalid` where it holds no value of that type (a number that is not one, a date no calendar has, a code with a box unfilled); an `issue` where the text says why (a line that fits no item type, JSON that does not parse, a value the schema's checks refuse: `checked`). */
export function toInput(
	derived: Derived,
	shown: Held,
	words: Words,
): { value: unknown } | { issue: string } | "invalid" {
	const made = converted(derived, shown, words);
	if (typeof made !== "object" || !("value" in made)) return made;
	const issue = checked(derived.checks, made.value, words);
	return issue === undefined ? made : { issue };
}

const FORMATS: Readonly<Record<string, RegExp>> = {
	uri: /^\s*[a-z][a-z\d+.-]*:/i,
	jwt: /^[^.]+\.[^.]*\.[^.]*$/,
};

/** What the schema's `checks` refuse in a value a field sends, as its issue: a string shorter or longer than its bounds or not in its format (the pattern zod emits beside it), a number outside its bounds or, for an integer, not whole. */
export function checked(
	checks: Checks,
	value: unknown,
	words: Words,
): string | undefined {
	const { minLength, maxLength, minimum, maximum, pattern, format } = checks;
	const { exclusiveMinimum: above, exclusiveMaximum: below } = checks;
	if (typeof value === "number") {
		if (checks.type === "integer" && !Number.isInteger(value))
			return words.wholeNumber;
		if (minimum !== undefined && value < minimum)
			return filled(words.leastNumber, { min: String(minimum) });
		if (above !== undefined && value <= above)
			return filled(words.moreThan, { min: String(above) });
		if (maximum !== undefined && value > maximum)
			return filled(words.mostNumber, { max: String(maximum) });
		if (below !== undefined && value >= below)
			return filled(words.lessThan, { max: String(below) });
		return undefined;
	}
	if (typeof value !== "string") return undefined;
	if (minLength !== undefined && value.length < minLength)
		return filled(words.fewestCharacters, { min: String(minLength) });
	if (maxLength !== undefined && value.length > maxLength)
		return filled(words.mostCharacters, { max: String(maxLength) });
	if (format === undefined) return undefined;
	const shape = FORMATS[format] ?? (pattern && new RegExp(pattern, "u"));
	return shape && !shape.test(value) ? words.badFormat : undefined;
}

function converted(
	derived: Derived,
	shown: Held,
	words: Words,
): { value: unknown } | { issue: string } | "invalid" {
	if (Array.isArray(shown))
		return { value: shown.map((key) => JSON.parse(key)) };
	if (typeof shown !== "string") return { value: shown };
	switch (derived.control) {
		case "pick":
			return { value: JSON.parse(shown) };
		case "lines": {
			const items: unknown[] = [];
			const lines = shown.split(/\r?\n/);
			for (const [at, text] of lines.entries()) {
				const line = text.trim();
				if (line === "") continue;
				const item = lineOf(line, derived.kinds ?? []);
				if (!item) {
					return { issue: filled(words.badLine, { at: String(at + 1) }) };
				}
				items.push(item.value);
			}
			return { value: items };
		}
		case "json":
			try {
				return { value: JSON.parse(shown) };
			} catch (error) {
				return {
					issue: error instanceof Error ? error.message : String(error),
				};
			}
		case "number": {
			const value = Number(shown.trim());
			return Number.isFinite(value) ? { value } : "invalid";
		}
		case "date": {
			const text = shown.trim();
			if (!derived.instant) return { value: text };
			const value = new Date(text);
			return Number.isNaN(value.getTime()) ? "invalid" : { value };
		}
		case "code":
			return shown.length === derived.checks.minLength
				? { value: shown }
				: "invalid";
		default:
			return { value: shown };
	}
}

function base64Of(bytes: Uint8Array): string {
	let binary = "";
	for (let at = 0; at < bytes.length; at += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
	}
	return btoa(binary);
}

/** The string a `file` field sends for the file picked: its text, or its bytes as base64. */
export async function readPicked(
	file: PickedFile,
	base64: boolean,
): Promise<string> {
	const read = new Response(await file.blob());
	return base64
		? base64Of(new Uint8Array(await read.arrayBuffer()))
		: read.text();
}

function inSentence(label: string): string {
	const first = /^\p{Lu}\p{Ll}+(?=\s|$)/u.exec(label)?.[0];
	return first === undefined
		? label
		: `${first.toLowerCase()}${label.slice(first.length)}`;
}

/** What a required field left empty says once the submit is pressed, naming the field: "Give the package directory." (`words.giveField`), or for a pick or a file "Pick the region." (`words.pickField`); a label that is a question ("By when?") is its own reason. */
export function requiredReason(
	words: Words,
	label: string,
	picks: boolean,
): string {
	if (label.trimEnd().endsWith("?")) return label;
	return filled(picks ? words.pickField : words.giveField, {
		label: inSentence(label),
	});
}

/** What a field that holds a value of the wrong type says (a number that is not one, a date no calendar has, a code with a box unfilled), naming the field by its label: "Check the retry limit." */
export function invalidReason(words: Words, label: string): string {
	return filled(words.checkField, { label: inSentence(label) });
}

/** A server's sentence as a field's error: a span between backticks is a `{ code }` run, so a machine name the server words into a refusal (an issue's `message`, a procedure's own `BAD_REQUEST` message) stands boxed in the mono under the field, as V7 asks of a machine name inside a sentence: `"No package at \`apps/billing\`."`. */
export function markedRuns(sentence: string): Run | Runs {
	const pieces = sentence.split("`");
	if (pieces.length < 3 || pieces.length % 2 === 0) return sentence;
	const runs: Run[] = [];
	pieces.forEach((piece, at) => {
		if (piece === "") return;
		runs.push(at % 2 === 1 ? { code: piece } : piece);
	});
	return runs;
}

/** The words a pick says while it holds nothing, as `pickWords` gives them. */
export interface PickWords {
	/** The empty choice's label. */
	none: string;
	/** The placeholder of a pick of one: only a required pick has one. */
	one: string | undefined;
	/** The placeholder of a pick of several. */
	several: string;
}

/** What a pick reads while it holds nothing, from the field's `empty` and the form's words: the empty choice's label (`none`), and the box's placeholder for one pick (`one`) and for several (`several`). */
export function pickWords(
	field: { required: boolean; empty?: string },
	words: { none: string; choose: string },
): PickWords {
	const { required, empty } = field;
	return {
		none: empty ?? words.none,
		one: required ? (empty ?? words.choose) : undefined,
		several: required ? (empty ?? words.choose) : (empty ?? words.none),
	};
}

const nothing = (held: Held | undefined): boolean =>
	held === undefined ||
	held === null ||
	held === "" ||
	held === false ||
	(Array.isArray(held) && held.length === 0);

/** Whether two values a field's control holds are one value: every control's empty is one (a switch's off, a typing control's empty box, no pick), and a pick of several reads as a set. */
export function sameHeld(a: Held | undefined, b: Held | undefined): boolean {
	if (Array.isArray(a) && Array.isArray(b)) {
		const [x, y] = [new Set<unknown>(a), new Set<unknown>(b)];
		return x.size === y.size && [...x].every((item) => y.has(item));
	}
	return a === b || (nothing(a) && nothing(b));
}

/** Where a field stands against its first value: `undefined` where it holds it. */
export function changeOf(
	first: Held | undefined,
	now: Held | undefined,
): ChangeKind | undefined {
	if (sameHeld(first, now)) return undefined;
	if (nothing(first)) return "added";
	return nothing(now) ? "removed" : "changed";
}

/** A group's identity among a form's groups: its title, else its place. */
export function groupKey(group: { title?: string }, index: number): string {
	return group.title ?? String(index);
}

/** The first of `fields` (in the order they stand) an issue names that can take focus (not disabled): the field a refusal hands focus to. */
export function firstRefused(
	fields: readonly { key: string; disabled: boolean }[],
	issues: readonly { path: readonly PropertyKey[] }[],
): string | undefined {
	const named = new Set(issues.map((issue) => String(issue.path[0])));
	return fields.find((field) => !field.disabled && named.has(field.key))?.key;
}
