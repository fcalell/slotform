import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { drew, isPlaced, placed } from "../acts.ts";
import type {
	Act,
	ChangeKind,
	Keyed,
	Option,
	OptionGroup,
	PickedFile,
	Run,
	Runs,
	Sent,
} from "../descriptors.ts";
import {
	type Can,
	changeOf,
	type Derived,
	derive,
	emptied,
	type FieldOptions,
	type FieldSpec,
	type FormFields,
	type FormGroupOf,
	type FormInput,
	type FormSubmit,
	firstRefused,
	formInput,
	type Held,
	type InputOf,
	invalidReason,
	isEmpty,
	keyedOptions,
	type Mutation,
	markedRuns,
	type OutputOf,
	type PickWords,
	type ProcedureSchema,
	pickWords,
	readPicked,
	requiredReason,
	standsUnder,
	toInput,
	toShown,
} from "../form.ts";
import { groupsOf, isGrouped, type PickOptions } from "../pick.ts";
import { stable } from "../plain.ts";
import {
	type Datum,
	type Drawn,
	endedReason,
	isSelection,
	readsOf,
	type Selection,
} from "../read.ts";
import { sameDeep } from "../same-by.ts";
import { Secret, typedSecret } from "../secret.ts";
import type { KeptEdits, KeptValue } from "../task.ts";
import { filled, type Words } from "../tokens.ts";
import type { ActPlatform, Attemptable, Prepared } from "./acts.ts";
import { failedSentence } from "./failed.ts";
import {
	createFormState,
	dirtyKeys,
	type FieldValue,
	type FieldValues,
	type FormSnapshot,
	type FormState,
	isSpent,
	sameValue,
	useFormState,
} from "./form-state.ts";
import { usePort } from "./port.ts";
import { useSelections } from "./read.ts";
import { useScopeIds } from "./scope.ts";
import { type HeldTask, sameTask, type TaskTerms, useTask } from "./task.ts";
import { useWords } from "./words.ts";

type Values = Readonly<Record<string, unknown>>;
type Spec = FieldSpec<unknown, Values, Datum<string>>;
type Choices = Datum<PickOptions<string>>;

interface FormModelBase<P extends Mutation, A> {
	/** The mutation the form submits, `api.x.create.mutation()`: its input schema gives every field its control, its optionality and its issue line. */
	act: P;
	/** The input keys the screen supplies (a scope id, a record id): sent with the input, never drawn. */
	given?: Partial<InputOf<P>>;
	/** The fields' first values (a form about a record), a selection paints the controls until its read lands. A secret is never one: its field says `saved`. */
	values?: Datum<Partial<InputOf<P>>>;
	/** How the form commits: `submit` (the default) sends every field from the bar, `field` has no bar and each field sends itself. */
	commit?: "submit" | "field";
	/** The submit act's words and what follows it. */
	submit?: FormSubmit;
	/** What the form is about, where neither the records its mutation declares nor what is `given` tell it: another subject is another task, with its own edits. */
	subject?: unknown;
	/** Hears the viewer's unfinished edits as they change, as plain data an app may store, and undefined once none stand (saved, discarded). A secret and a picked file are named, never kept. */
	onEdits?: (kept: KeptEdits | undefined) => void;
	/** Edits kept from before, put back once into the same task while the viewer has made none. Where the record changed since, the form says so before it saves. */
	restore?: KeptEdits;
	/** Called with the output once the procedure resolves and the input it was sent, without its secrets; a promise it returns keeps the submit pending until it settles. */
	onDone?: (output: OutputOf<P>, input: InputOf<P>) => unknown;
	/** Other acts in the form's bar, each keyed, beside its submit, which is the bar's primary (a Cancel). */
	acts?: readonly A[];
	/** What the caller must be allowed to do to submit, as an ability's `[action, subject]`: a caller who may not stands the fields disabled and the submit blocked. */
	can?: Can;
	/** The form cannot be changed and this is the reason, said once over its fields (a sentence; wraps): each field reads as its value in words and the form has no submit. One field's own reason is its `locked`. */
	locked?: string;
	/** What the form's fields hold, read once for the form's frame. */
	read?: Selection<unknown>;
}

/** What the form model reads of a form's props: its procedure and its field labels (`fields` or `groups`, never both), `A` the platform's act in its bar and `E` its empty state, which a group takes. */
export type FormModelProps<
	P extends Mutation = Mutation,
	A = Act,
	E = never,
> = FormModelBase<P, A> &
	(
		| {
				/** The fields the form draws, keyed by the input's keys in the order they stand. */
				fields: FormFields<InputOf<P>, Datum<string>>;
				/** Not given with `fields`. */
				groups?: never;
		  }
		| {
				/** Not given with `groups`. */
				fields?: never;
				/** Titled runs of fields, each under its band. */
				groups: readonly FormGroupOf<InputOf<P>, Datum<string>, E>[];
		  }
	);

/** What a field draws and says now, and the calls its control makes. */
export interface FieldModel {
	/** The input key the field draws. */
	key: string;
	/** The field's spec as the props give it. */
	spec: Spec;
	/** What the procedure's input schema says of the key. */
	derived: Derived;
	/** Under the label: the `locked` reason, that the field's write is held, else the field's description once it lands. */
	description: string | undefined;
	/** The server's refusal of the value, else what is wrong with it once that is shown: a typed value's issue as the viewer goes on to another field, any problem on a press of the submit. It stands until the value is right, and waits to be shown again after that. */
	error: Run | Runs | undefined;
	/** Set afresh when a refusal names this field first in the fields' order: the platform hands its control focus, once per refusal. */
	seek: object | undefined;
	/** The viewer went on to another field: a typed value's issue shows. */
	leave: () => void;
	/** The field may be left empty and says so (never in a form that commits by field). */
	optional: boolean;
	/** The field stands inert: the caller may not submit, or the field is `locked`. */
	disabled: boolean;
	/** What the control holds; a selection of the form's values paints it until its read lands. Always undefined for a secret field, whose control takes `secret`. */
	value: Datum<Held | undefined>;
	/** How the field's pick draws and its choices, flat or under group labels, each value the key the field holds: a `list` or `segments` field's at hand, a pick of `several`'s, or a pick of `one`'s with the empty choice first on a field that may be left empty. */
	pick:
		| { as: "list" | "segments"; options: PickOptions<string> }
		| { as: "several"; options: Choices }
		| { as: "one"; options: Datum<PickOptions<string | null>> };
	/** What a pick reads while it holds nothing. */
	said: PickWords;
	/** Where the field stands against the value the form was given, `undefined` where it holds it or was given none: its change mark. */
	change: ChangeKind | undefined;
	/** The viewer's change. */
	set: (next: Held) => unknown;
	/** The field's own send, in a form that commits by field: it holds the value and returns the save's promise, which never rejects (a refusal is the field's `error`). */
	commit: ((next: Held) => Promise<void>) | undefined;
	/** What a secret field's control works with; undefined for any other field. */
	secret: SecretModel | undefined;
}

export interface SecretModel {
	/** The field holds something typed. */
	filled: boolean;
	/** What was typed, for a control drawn anew to put in its box and nowhere else. */
	typed: () => string;
	type: (text: string) => void;
	/** The field's own send, in a form that commits by field. */
	commit: (() => Promise<void>) | undefined;
	/** The server holds a value: whether it is being replaced, its Replace, and its Remove where the field may be empty. */
	saved:
		| {
				replacing: boolean;
				replace: () => void;
				remove: (() => Promise<void>) | undefined;
		  }
		| undefined;
}

/** One field of a form where it stands; `useField` draws it, again when it changes and on no other field's edit. */
export interface FormField {
	readonly key: string;
	readonly label: string;
	readonly state: FormState;
	readonly at: (snapshot: FormSnapshot) => FieldModel;
}

/** One run of a form's fields: a group of the props. */
export interface GroupModel<E> {
	title: string | undefined;
	description: string | undefined;
	fields: readonly FormField[];
	/** The group's frame read: its `values` where they are a selection. */
	read: Selection<unknown> | undefined;
	/** The fields' sentence when that read is empty. */
	empty: E | undefined;
}

/** The record changed while the viewer edited it: nothing saves until one of the two is taken. */
export interface FormConflict {
	/** Drops the edits for the record as it is now. */
	take: () => void;
	/** Keeps the edits, over the record as it is now. */
	keep: () => void;
}

/** The act a form submits with. */
export type SubmitAct = Keyed<Act> &
	Pick<Attemptable, "check" | "within" | "frozen">;

/** A form's model: its fields, its bar, its read, the reads the bar paints under besides the form's own, and `clear`, which drops the viewer's edits and the refusals they drew. */
export interface FormModel<P extends Mutation, A, E = never> {
	/** Every field in the order it stands. */
	fields: readonly FormField[];
	/** The props' groups, each with its fields; undefined on a form of `fields`. */
	groups: readonly GroupModel<E>[] | undefined;
	/** How the form commits. */
	commit: "submit" | "field" | undefined;
	/** The bar's acts, the submit keyed `submit` and primary, and `note`, how many fields stand with an error. A press of the submit while a field has a problem sends nothing: every problem shows and the first takes focus. */
	bar: { acts: (A | SubmitAct)[]; note: string | undefined } | undefined;
	/** The form's frame: its `read`, else a selection of its `values`. */
	read: Selection<unknown> | undefined;
	state: FormState;
	/** The input the fields make: `given` and every field that holds a value, as the procedure would take them, a file as the picked file, a secret never. */
	sentAt: (snapshot: FormSnapshot) => Partial<InputOf<P>>;
	/** The reads the bar paints under besides the form's own: the ability `can` asks. */
	outer: readonly unknown[];
	/** A field holds a value other than its first: what a leave asks about. A value put back is no edit. */
	edited: boolean;
	conflict: FormConflict | undefined;
	/** Why the form cannot be changed: its fields read as words and it has no submit. */
	locked: string | undefined;
	/** Drops the viewer's edits and the refusals they drew. */
	clear: () => void;
}

/** A form's task: the props it was opened over and the owner of its edits. */
export type FormTask<T> = HeldTask<T, FormState>;

const isEdited = (state: FormState) => dirtyKeys(state.get()).length > 0;
const release = (state: FormState) => state.clear();

/** The task of a form, or of the host that draws one (a sheet): its props are held while its edits stand and another subject is given. */
export function useFormTask<T>(
	given: T,
	open: boolean,
	terms: (given: T) => TaskTerms,
): FormTask<T> {
	return useTask(given, {
		open,
		terms,
		create: createFormState,
		edited: isEdited,
		release,
	});
}

/** What a form's props say of its task. */
export const formTerms = (props: {
	act: Mutation;
	given?: object;
	subject?: unknown;
}): TaskTerms => ({
	operation: props.act.path,
	given: props.given as Values | undefined,
	subject: props.subject,
});

const keyedOf = (listed: Datum<FieldOptions<unknown>>): Choices =>
	isSelection(listed) ? listed.select(keyedOptions) : keyedOptions(listed);

function pickOf(
	derived: Derived,
	spec: Spec,
	given: Choices | undefined,
	none: string,
): FieldModel["pick"] {
	const enumerated = (derived.values ?? []).map((value) => ({
		value,
		label: value,
	}));
	if (spec.control === "list" || spec.control === "segments") {
		return {
			as: spec.control,
			options: keyedOptions<unknown>(spec.options ?? enumerated),
		};
	}
	const listed = given ?? keyedOptions(enumerated);
	if (derived.control === "several") return { as: "several", options: listed };
	if (derived.required) return { as: "one", options: listed };
	const empty: Option<string | null> = { value: null, label: none };
	const led = (all: PickOptions<string>): PickOptions<string | null> =>
		isGrouped<Option, OptionGroup>(all)
			? [{ options: [empty] }, ...all]
			: [empty, ...all];
	return {
		as: "one",
		options: isSelection(listed) ? listed.select(led) : led(listed),
	};
}

function naming<T>(where: string, run: () => T): T {
	try {
		return run();
	} catch (error) {
		throw new Error(
			`Form: ${where} ${error instanceof Error ? error.message : String(error)}`,
		);
	}
}

interface Problem {
	missing: boolean;
	message: string;
}

interface Made {
	problems: ReadonlyMap<string, Problem>;
	sent: Values;
	choices: ReadonlyMap<string, Choices>;
	off: ReadonlySet<string>;
}

const NO_FIELDS: Record<string, never> = {};
const UNKEPT: readonly string[] = ["secret", "file"];
const CHOSEN: readonly string[] = ["switch", "pick", "several", "file"];

const flat = (listed: PickOptions<string>) =>
	groupsOf(listed).flatMap((group) =>
		group.options.map((option) => option.value),
	);

function within(
	value: FieldValue | undefined,
	among: Choices | undefined,
): FieldValue | undefined {
	if (value === undefined || value === null || !among || isSelection(among))
		return value;
	const keys = new Set(flat(among));
	if (typeof value === "string") return keys.has(value) ? value : undefined;
	return Array.isArray(value) ? value.filter((one) => keys.has(one)) : value;
}

const asHeld = (value: FieldValue | undefined): Held | undefined =>
	value instanceof Secret ? undefined : value;

const disclosed = (input: Values): Values =>
	Object.fromEntries(
		Object.entries(input).filter(([, value]) => !(value instanceof Secret)),
	);

const kept = (value: FieldValue | undefined): KeptValue =>
	typeof value === "string" ||
	typeof value === "boolean" ||
	Array.isArray(value)
		? value
		: null;

const sameChoices = (
	a: ReadonlyMap<string, Choices>,
	b: ReadonlyMap<string, Choices>,
) => a.size === b.size && [...a].every(([key, one]) => b.get(key) === one);

function sameModel(a: FieldModel, b: FieldModel): boolean {
	const value =
		isSelection(a.value) || isSelection(b.value)
			? a.value === b.value
			: sameDeep(a.value, b.value);
	return (
		value &&
		a.spec === b.spec &&
		a.description === b.description &&
		sameDeep(a.error, b.error) &&
		a.seek === b.seek &&
		a.disabled === b.disabled &&
		a.change === b.change &&
		a.pick === b.pick &&
		a.secret?.filled === b.secret?.filled &&
		a.secret?.saved?.replacing === b.secret?.saved?.replacing
	);
}

/** A field as it stands, drawn again when what it draws changes and on no other field's edit. */
export function useField(field: FormField): FieldModel {
	return useFormState(field.state, field.at, sameModel);
}

interface Remembered {
	readonly listed: Map<string, { by: unknown; at: string; choices: Choices }>;
	readonly picks: Map<string, { from: unknown; pick: FieldModel["pick"] }>;
	readonly painted: Map<
		string,
		{ from: unknown; value: Selection<Held | undefined> }
	>;
}

const remembered = new WeakMap<FormState, Remembered>();

function rememberedOf(state: FormState): Remembered {
	const known = remembered.get(state);
	if (known) return known;
	const made: Remembered = {
		listed: new Map(),
		picks: new Map(),
		painted: new Map(),
	};
	remembered.set(state, made);
	return made;
}

function refusedAt(sentence: string): Error {
	const error = new Error(sentence);
	placed(error);
	return error;
}

function noted(words: Words, count: number): string | undefined {
	if (count === 0) return undefined;
	return count === 1
		? words.attendAnswer
		: filled(words.attendAnswers, { count: String(count) });
}

function shownFields(
	path: string,
	form: FormInput,
	specs: readonly (readonly [string, Spec])[],
	given: Values,
): Map<string, Derived> {
	const input = form.schema;
	const named = new Set(specs.map(([key]) => key));
	const shown = new Map<string, Derived>();
	for (const [key, spec] of specs) {
		naming(`${path}.${key}`, () => {
			if (spec.name !== undefined && !input.properties?.[spec.name])
				throw new Error(
					`names "${spec.name}" for the file's name, which the input lacks`,
				);
			const by = form.only.get(key)?.by;
			if (by !== undefined && named.has(by) && !shown.has(by))
				throw new Error(`stands before "${by}", the key that switches it`);
			const reads = typeof spec.options === "function" || spec.when;
			if (reads && spec.from === undefined)
				throw new Error(
					"reads the draft in its `options` or `when` and names no key it reads (`from`)",
				);
			for (const one of (spec.from ?? []) as readonly string[]) {
				if (shown.get(one)?.control === "secret")
					throw new Error(`reads "${one}", a secret`);
				if (!shown.has(one) && !(one in given))
					throw new Error(
						`reads "${one}", which is neither given nor a field before it`,
					);
			}
			shown.set(
				key,
				derive(input, key, spec.control, spec.options !== undefined),
			);
		});
	}
	return shown;
}

interface Planned {
	props: FormModelProps;
	specs: readonly (readonly [string, Spec])[];
	state: FormState;
	entry: ProcedureSchema | undefined;
	words: Words;
	loaded: Drawn<Values | undefined>;
	groupLoaded: readonly Drawn<Values | undefined>[];
	described: readonly Drawn<string | undefined>[];
	denied: string | undefined;
}

function planOf(from: Planned) {
	const { props, specs, state, entry, words, loaded, groupLoaded } = from;
	const { path } = props.act;
	if (!entry)
		throw new Error(`Form: no schema for ${path}; run \`slotform generate\``);
	if (entry.kind !== "mutation" || !entry.input)
		throw new Error(`Form: ${path} is not a mutation over an object`);
	const { input: schema, revisionField } = entry;
	const form = naming(path, () => formInput(schema));
	const input = form.schema;
	const given = (props.given ?? {}) as Values;
	const specOf = new Map(specs);
	const shown = shownFields(path, form, specs, given);
	const keys = [...shown.keys()];
	const groupAt = new Map<string, number>();
	props.groups?.forEach((group, at) => {
		if (group.values !== undefined)
			for (const key of Object.keys(group.fields)) groupAt.set(key, at);
	});
	const record = props.values !== undefined || groupAt.size > 0;
	const named = new Set<string>(
		specs.flatMap(([, spec]) => (spec.name ? [spec.name as string] : [])),
	);
	const ruledOut = (key: string) => {
		const by = form.only.get(key)?.by;
		return by !== undefined && by in given && !standsUnder(form, key, given);
	};
	for (const key of input.required ?? []) {
		if (
			ruledOut(key) ||
			key === entry.scope ||
			(key === revisionField && record) ||
			key in given ||
			named.has(key) ||
			shown.has(key)
		)
			continue;
		throw new Error(
			props.commit === "field"
				? `Form: ${path} commits by field, so it needs "${key}" given`
				: `Form: ${path} needs "${key}": make it a field or give it`,
		);
	}

	const sourceOf = (key: string) => {
		const at = groupAt.get(key);
		return at === undefined
			? { drawn: loaded, source: props.values as Datum<unknown> }
			: {
					drawn: groupLoaded[at] as Drawn<Values | undefined>,
					source: props.groups?.[at]?.values as Datum<unknown>,
				};
	};
	const base: Record<string, FieldValue | undefined> = {};
	let waits = false;
	for (const [key, derived] of shown) {
		const { drawn } = sourceOf(key);
		if (drawn.painted) {
			waits = true;
			continue;
		}
		const first = drawn.value?.[key];
		if (derived.control !== "secret") base[key] = toShown(derived, first);
		else if (first === undefined || first === null) base[key] = undefined;
		else
			throw new Error(
				`Form: ${path}.${key} is a secret, which never comes back from the server: say \`saved\` on the field and leave it out of \`values\``,
			);
	}
	const revision = revisionField
		? (given[revisionField] ??
			(loaded.painted ? undefined : loaded.value?.[revisionField]))
		: undefined;

	const cache = rememberedOf(state);
	const readBy = (key: string) =>
		(specOf.get(key)?.from ?? []) as readonly string[];
	const draftOf = (key: string, sent: Values): Values =>
		Object.fromEntries(readBy(key).map((one) => [one, sent[one]]));
	const choicesOf = (key: string, sent: Values): Choices | undefined => {
		const options = specOf.get(key)?.options;
		if (!options) return undefined;
		const asks = typeof options === "function";
		const draft = asks ? draftOf(key, sent) : {};
		const at = asks ? stable(draft) : "";
		const known = cache.listed.get(key);
		if (known?.by === options && known.at === at) return known.choices;
		const made = keyedOf(
			asks ? options(draft) : (options as Datum<FieldOptions<unknown>>),
		);
		const choices =
			known && !isSelection(made) && sameDeep(made, known.choices)
				? known.choices
				: made;
		cache.listed.set(key, { by: options, at, choices });
		return choices;
	};

	const done = new WeakMap<FieldValues, Made>();
	const compute = (values: FieldValues): Made => {
		const problems = new Map<string, Problem>();
		const sent: Record<string, unknown> = { ...given };
		const choices = new Map<string, Choices>();
		const off = new Set<string>();
		for (const [key, derived] of shown) {
			const spec = specOf.get(key) as Spec;
			if (
				!standsUnder(form, key, sent) ||
				(spec.when && !spec.when(draftOf(key, sent)))
			) {
				off.add(key);
				continue;
			}
			const listed = choicesOf(key, sent);
			if (listed) choices.set(key, listed);
			let value =
				typeof spec.options === "function"
					? within(values[key], listed)
					: values[key];
			if (value instanceof Secret) {
				sent[key] = value;
				continue;
			}
			if (derived.control === "secret" && spec.saved) continue;
			if (
				value === undefined &&
				derived.control === "switch" &&
				derived.required
			)
				value = false;
			if (value === undefined || isEmpty(derived, value)) {
				if (derived.nullable) sent[key] = null;
				else if (derived.required)
					problems.set(key, {
						missing: true,
						message: requiredReason(
							words,
							spec.label,
							derived.control === "pick" || derived.control === "file",
						),
					});
				continue;
			}
			const made = toInput(derived, value as Held, words);
			if (made === "invalid")
				problems.set(key, {
					missing: false,
					message: invalidReason(words, spec.label),
				});
			else if ("issue" in made)
				problems.set(key, { missing: false, message: made.issue });
			else sent[key] = made.value;
		}
		return { problems, sent, choices, off };
	};
	const make = ({ values }: FormSnapshot): Made => {
		const known = done.get(values);
		if (known) return known;
		const made = compute(values);
		done.set(values, made);
		return made;
	};

	const clearRefused = (key: string) =>
		state.note({
			refused: state
				.get()
				.facts.refused.filter((issue) => issue.path[0] !== key),
		});
	const stillSaid = (before: Made) => {
		const after = make(state.get());
		const { facts } = state.get();
		state.note({
			shown: new Set(
				[...facts.shown].filter((key) => {
					const now = after.problems.get(key)?.message;
					return now !== undefined && now === before.problems.get(key)?.message;
				}),
			),
			refused: facts.refused.filter(({ path: [at] }) =>
				sameDeep(before.sent[String(at)], after.sent[String(at)]),
			),
		});
	};
	const descend = (key: string) => {
		const changed = new Set([key]);
		for (const one of keys) {
			if (typeof specOf.get(one)?.options !== "function") continue;
			if (!readBy(one).some((each) => changed.has(each))) continue;
			const held = state.get().values[one];
			const listed = make(state.get()).choices.get(one);
			const left = isSelection(listed) ? undefined : within(held, listed);
			if (sameValue(left, held)) continue;
			state.set(one, left);
			changed.add(one);
		}
	};

	return {
		keys,
		given,
		record,
		revisionField,
		denied: from.denied,
		base,
		waits,
		revision: revision === undefined ? undefined : String(revision),
		make,
		edit: (key: string, next: FieldValue | undefined) =>
			state.batch(() => {
				const before = make(state.get());
				state.set(key, next);
				descend(key);
				stillSaid(before);
				clearRefused(key);
			}),
		type: (key: string, text: string) =>
			state.batch(() => {
				state.type(key, text);
				clearRefused(key);
			}),
		specOf: (key: string) => specOf.get(key) as Spec,
		derivedOf: (key: string) => shown.get(key),
		descriptionOf(key: string): string | undefined {
			const said = from.described[specs.findIndex(([each]) => each === key)];
			return said === undefined || said.painted ? undefined : said.value;
		},
		errorOf(key: string, at: FormSnapshot): Run | Runs | undefined {
			const said = at.facts.refused.find((issue) => issue.path[0] === key);
			if (said) return markedRuns(said.message);
			return at.facts.shown.has(key)
				? make(at).problems.get(key)?.message
				: undefined;
		},
		choiceIssue(
			key: string,
			at: FormSnapshot,
			landed: ReadonlyMap<string, Drawn<PickOptions<string>>>,
		): string | undefined {
			const drawn = landed.get(key);
			const value = at.values[key];
			if (!drawn || value === undefined || value === null) return undefined;
			const still = (one: string) => sameValue(at.values[one], at.base[one]);
			if (still(key) && readBy(key).every(still)) return undefined;
			if (drawn.painted)
				return drawn.phase === "failed" || drawn.phase === "missing"
					? words.choicesFailed
					: words.choicesWaiting;
			const listed: readonly unknown[] = flat(drawn.value);
			if (listed.length === 0) return words.noChoices;
			return [value].flat().every((one) => listed.includes(one))
				? undefined
				: requiredReason(words, specOf.get(key)?.label ?? key, true);
		},
		paintedOf(key: string): Selection<Held | undefined> | undefined {
			const { drawn, source } = sourceOf(key);
			const derived = shown.get(key) as Derived;
			if (!drawn.painted || !isSelection(source)) return undefined;
			if (derived.control === "secret") return undefined;
			const known = cache.painted.get(key);
			if (known?.from === source) return known.value;
			const value = (source as Selection<Values | undefined>).select((all) =>
				toShown(derived, all?.[key]),
			);
			cache.painted.set(key, { from: source, value });
			return value;
		},
		pickOf(
			key: string,
			choices: Choices | undefined,
			none: string,
		): FieldModel["pick"] {
			const spec = specOf.get(key) as Spec;
			const by = choices ?? spec;
			const known = cache.picks.get(key);
			if (known?.from === by) return known.pick;
			const pick = pickOf(shown.get(key) as Derived, spec, choices, none);
			cache.picks.set(key, { from: by, pick });
			return pick;
		},
		sentValues(at: FormSnapshot): FieldValues {
			const { off } = make(at);
			return Object.fromEntries(
				keys.filter((key) => !off.has(key)).map((key) => [key, at.values[key]]),
			);
		},
		kept(task: KeptEdits["task"]): KeptEdits | undefined {
			const at = state.get();
			const dirty = dirtyKeys(at);
			if (dirty.length === 0) return undefined;
			const hidden = (key: string) =>
				UNKEPT.includes(shown.get(key)?.control ?? "");
			const edits = dirty.filter((key) => !hidden(key));
			const pick = (values: FieldValues) =>
				Object.fromEntries(edits.map((key) => [key, kept(values[key])]));
			return {
				task,
				revision: at.facts.revision,
				base: pick(at.base),
				edits: pick(at.values),
				omitted: dirty.filter(hidden),
			};
		},
		restore(edits: KeptEdits): void {
			state.batch(() => {
				const { facts, base: now } = state.get();
				for (const [key, value] of Object.entries(edits.edits)) {
					const derived = shown.get(key);
					if (derived && !UNKEPT.includes(derived.control))
						state.set(key, value ?? undefined);
				}
				const moved =
					facts.revision === undefined
						? Object.entries(edits.base).some(
								([key, was]) => !sameValue(was ?? undefined, now[key]),
							)
						: edits.revision !== facts.revision;
				if (moved) state.note({ conflict: true });
			});
		},
	};
}

/** The model of a form over `props`, whose edits the `task` holds: a `Form`, a `Gate` or a `Sheet` draws it. `stays` says the form stands after its submit. */
export function useFormModel<P extends Mutation, A = Act, E = never>(
	props: FormModelProps<P, A, E>,
	task: Omit<FormTask<unknown>, "shown">,
	stays: boolean,
	platform: Pick<ActPlatform, "toast">,
): FormModel<P, A, E>;
export function useFormModel<P extends Mutation, A = Act, E = never>(
	props: FormModelProps<P, A, E> | undefined,
	task: Omit<FormTask<unknown>, "shown">,
	stays: boolean,
	platform: Pick<ActPlatform, "toast">,
): FormModel<P, A, E> | undefined;
export function useFormModel<P extends Mutation, A = Act, E = never>(
	props: FormModelProps<P, A, E> | undefined,
	task: Omit<FormTask<unknown>, "shown">,
	stays: boolean,
	platform: Pick<ActPlatform, "toast">,
): FormModel<P, A, E> | undefined {
	const port = usePort();
	const words = useWords();
	const { state, identity } = task;
	const can = props?.can;
	const { organizationId } = useScopeIds();
	const may = can && port.may(organizationId, can);
	const mayHere = may
		? may.select((yes) => (yes ? (true as const) : words.denied))
		: true;
	const [loaded, allowed] = useSelections([props?.values, mayHere] as const);
	const groupLoaded = useSelections(
		(props?.groups ?? []).map((group) => group.values),
	);
	const specs = (
		props ? (props.groups ?? [{ fields: props.fields }]) : []
	).flatMap((group) =>
		Object.entries((group.fields ?? NO_FIELDS) as Record<string, Spec>),
	);
	const described = useSelections(specs.map(([, spec]) => spec.description));
	const plan = props
		? planOf({
				props: props as unknown as FormModelProps,
				specs,
				state,
				entry: port.schemaOf(props.act.path),
				words,
				loaded: loaded as Drawn<Values | undefined>,
				groupLoaded: groupLoaded as readonly Drawn<Values | undefined>[],
				described: described as readonly Drawn<string | undefined>[],
				denied:
					allowed.painted || allowed.value === true
						? undefined
						: String(allowed.value),
			})
		: undefined;
	const standing = useFormState(
		state,
		(at) => {
			if (!plan) return undefined;
			const { choices, off } = plan.make(at);
			return {
				choices,
				off,
				errors: plan.keys.filter((key) => plan.errorOf(key, at) !== undefined)
					.length,
				edited: dirtyKeys(at).length > 0,
				conflict: at.facts.conflict,
			};
		},
		(a, b) =>
			a !== undefined &&
			b !== undefined &&
			sameChoices(a.choices, b.choices) &&
			sameDeep([...a.off], [...b.off]) &&
			a.errors === b.errors &&
			a.edited === b.edited &&
			a.conflict === b.conflict,
	);
	const listed = [...(standing?.choices ?? [])];
	const drawn = useSelections(listed.map(([, choices]) => choices));
	const landed = new Map(
		listed.map(
			([key], at) => [key, drawn[at] as Drawn<PickOptions<string>>] as const,
		),
	);

	useLayoutEffect(() => {
		if (plan) state.read(plan.base, plan.revision);
	});
	const now = { plan, props, landed, identity };
	const live = useRef(now);
	useLayoutEffect(() => {
		live.current = now;
	});
	const [restored] = useState(() => new WeakSet<FormState>());
	const restore = props?.restore;
	const ready = plan?.waits === false;
	useEffect(() => {
		if (!restore || !ready || restored.has(state)) return;
		if (!sameTask(restore.task, identity)) return;
		restored.add(state);
		if (!isEdited(state)) live.current.plan?.restore(restore);
	}, [restore, ready, state, identity, restored]);
	useEffect(() => {
		let said = false;
		let waiting = false;
		let left = false;
		const tell = () => {
			waiting = false;
			const { plan: at, props: held, identity: of } = live.current;
			if (left || !at || !held?.onEdits) return;
			const edits = at.kept(of);
			if (edits === undefined && !said) return;
			said = edits !== undefined;
			held.onEdits(edits);
		};
		const stop = state.subscribe(() => {
			if (waiting) return;
			waiting = true;
			queueMicrotask(tell);
		});
		return () => {
			left = true;
			stop();
		};
	}, [state]);

	if (!props || !plan || !standing) return undefined;
	const { act, values, submit, read, locked } = props;
	const byField = props.commit === "field";

	const checkNow = () => {
		const { landed: choices } = live.current;
		const at = state.get();
		if (plan.waits || at.facts.owed) throw refusedAt(words.choicesWaiting);
		const { problems, off } = plan.make(at);
		const first = plan.keys.find((one) => problems.has(one));
		if (first !== undefined) {
			state.note({ shown: new Set(problems.keys()), seek: { key: first } });
			throw refusedAt(problems.get(first)?.message ?? "");
		}
		for (const key of plan.keys) {
			const message = off.has(key)
				? undefined
				: plan.choiceIssue(key, at, choices);
			if (message === undefined) continue;
			state.note({ refused: [{ path: [key], message }], seek: { key } });
			throw refusedAt(message);
		}
		state.note({ refused: [] });
	};

	const failed = (error: unknown, sent: FieldValues) => {
		const outcome = port.outcome(error);
		if (outcome === "applied")
			return state.acknowledge(sent, plan.record, undefined);
		if (outcome === "unknown") state.doubt(sent);
		const held = state.get().values;
		const same = (key: string) => sameValue(sent[key], held[key]);
		const spent = Object.keys(sent).filter(
			(key) => same(key) && isSpent(sent[key]),
		);
		const issues = port
			.issues(error)
			.filter(({ path: [at] }) => !(String(at) in sent) || same(String(at)));
		const refused = [
			...issues,
			...spent
				.filter((key) => !issues.some((issue) => issue.path[0] === key))
				.map((key) => ({ path: [key], message: words.retypeSecret })),
		];
		state.batch(() => {
			for (const key of spent) state.set(key, undefined);
			if (refused.length === 0) return;
			const key = firstRefused(
				plan.keys.map((one) => ({
					key: one,
					disabled: plan.specOf(one).locked !== undefined,
				})),
				refused,
			);
			state.note({ refused, ...(key !== undefined && { seek: { key } }) });
		});
		if (issues.length > 0) {
			drew(error);
			if (issues.every(({ path: [at] }) => plan.derivedOf(String(at))))
				placed(error);
		} else if (outcome === "refused" && plan.revisionField)
			for (const one of readsOf(values)) void port.retry(one);
	};

	const preparing = (sent: FieldValues): Prepared => ({
		prepare: async (input) => {
			const out: Record<string, unknown> = { ...(input as Values) };
			for (const [key, value] of Object.entries(input as Values)) {
				const derived = plan.derivedOf(key);
				if (derived?.control !== "file" || !value) continue;
				const file = value as PickedFile;
				out[key] = await readPicked(file, derived.base64);
				const { name } = plan.specOf(key);
				if (name) out[name] = file.name;
			}
			const { revision } = state.get().facts;
			if (plan.revisionField && revision !== undefined)
				out[plan.revisionField] = revision;
			return out;
		},
		acknowledged: (_output, revision) => {
			if (plan.record) state.acknowledge(sent, true, revision);
		},
	});

	const followed = async (output: unknown, input: Values): Promise<boolean> => {
		try {
			await live.current.props?.onDone?.(
				output as OutputOf<P>,
				disclosed(input) as InputOf<P>,
			);
			return true;
		} catch (error) {
			drew(error);
			platform.toast(words.actApplied, { tone: "failed" });
			return false;
		}
	};

	const send = Object.defineProperty({ mutation: act }, "input", {
		enumerable: true,
		get: () => plan.make(state.get()).sent,
	}) as unknown as Sent;
	const submitAct: SubmitAct = {
		...submit,
		key: "submit",
		primary: true as const,
		label: submit?.label ?? words.save,
		blocked:
			plan.denied ??
			endedReason(words, loaded.painted ? loaded.phase : undefined) ??
			(standing.conflict ? words.editConflict : undefined),
		frozen: true,
		send,
		check: checkNow,
		within: async (run) => {
			const at = state.get();
			const { sent: input } = plan.make(at);
			const sent = plan.sentValues(at);
			let output: unknown;
			try {
				output = await run(preparing(sent));
			} catch (error) {
				failed(error, sent);
				throw error;
			}
			const shownOn = await followed(output, input);
			if (!plan.record && (!shownOn || (stays && submit?.to === undefined)))
				state.acknowledge(sent, false, undefined);
			return output;
		},
	};

	const commitOne = async (
		key: string,
		next: FieldValue | undefined,
	): Promise<void> => {
		const derived = plan.derivedOf(key) as Derived;
		const { label } = plan.specOf(key);
		const was = state.get().values[key];
		if (!(next instanceof Secret)) plan.edit(key, next);
		const refuse = (message: string) =>
			state.note({ refused: [{ path: [key], message }] });
		const made: Record<string, unknown> = { ...plan.given };
		if (next instanceof Secret) made[key] = next;
		else if (isEmpty(derived, next)) {
			const empty = emptied(derived);
			if (empty === "required")
				return refuse(requiredReason(words, label, false));
			if (empty !== "absent") made[key] = empty.value;
		} else {
			const one = toInput(derived, next as Held, words);
			if (one === "invalid") return refuse(invalidReason(words, label));
			if ("issue" in one) return refuse(one.issue);
			made[key] = one.value;
		}
		const at = state.get();
		const before = at.facts.held.get(key);
		before?.();
		if (before && sameValue(at.values[key], at.base[key])) return;
		const issue = at.facts.conflict
			? words.editConflict
			: plan.choiceIssue(key, at, live.current.landed);
		if (issue !== undefined) return refuse(issue);
		const sent: FieldValues = { [key]: at.values[key] };
		let mine: (() => void) | undefined;
		const held = (discard: (() => void) | undefined) => {
			const now = new Map(state.get().facts.held);
			if (discard) now.set(key, discard);
			else if (now.get(key) === mine) now.delete(key);
			mine = discard;
			state.note({ held: now });
		};
		const stands = () => {
			const { facts, values: held } = state.get();
			return !facts.owed && !facts.conflict && sameValue(held[key], sent[key]);
		};
		try {
			const output = await port.send(act, made, {
				...preparing(sent),
				stands,
				held,
			});
			if (!plan.record) state.acknowledge(sent, true, undefined);
			if (submit?.done) platform.toast(submit.done);
			await followed(output, made);
		} catch (error) {
			drew(error);
			if (isPlaced(error)) return;
			if (!sameValue(state.get().values[key], sent[key])) return;
			failed(error, sent);
			const outcome = port.outcome(error);
			if (outcome === "applied") return;
			const { facts } = state.get();
			if (CHOSEN.includes(derived.control) && outcome !== "unknown")
				state.set(key, was);
			if (!facts.refused.some((one) => one.path[0] === key))
				refuse(failedSentence(port, words, error, true));
		}
	};

	const secretOf = (key: string, at: FormSnapshot): SecretModel => {
		const derived = plan.derivedOf(key) as Derived;
		const held = () => {
			const value = state.get().values[key];
			return value instanceof Secret ? value : undefined;
		};
		const remove = async () => {
			const input = { ...plan.given, [key]: derived.nullable ? null : "" };
			const output = await port.send(
				act,
				input,
				preparing({ [key]: undefined }),
			);
			await followed(output, input);
		};
		return {
			filled: at.values[key] instanceof Secret,
			typed: () => {
				const value = held();
				return value ? (typedSecret(value) ?? "") : "";
			},
			type: (text) => plan.type(key, text),
			commit: byField
				? async () => {
						const value = held();
						if (value) await commitOne(key, value);
					}
				: undefined,
			saved: plan.specOf(key).saved
				? {
						replacing: at.facts.replacing.has(key),
						replace: () =>
							state.note({
								replacing: new Set([...state.get().facts.replacing, key]),
							}),
						remove: derived.required ? undefined : remove,
					}
				: undefined,
		};
	};

	const field = (key: string, spec: Spec): FormField => {
		const derived = plan.derivedOf(key) as Derived;
		const said = pickWords(
			{ required: derived.required, empty: spec.empty },
			words,
		);
		const hidden = derived.control === "secret";
		const set = (next: Held) => plan.edit(key, next);
		const commit = byField ? (next: Held) => commitOne(key, next) : undefined;
		const leave = () => {
			const at = state.get();
			if (sameValue(at.values[key], at.base[key])) return;
			if (plan.make(at).problems.get(key)?.missing === false)
				state.note({ shown: new Set([...at.facts.shown, key]) });
		};
		return {
			key,
			label: spec.label,
			state,
			at: (at) => {
				const { choices } = plan.make(at);
				const { seek } = at.facts;
				const listed =
					typeof spec.options === "function" ? choices.get(key) : undefined;
				return {
					key,
					spec,
					derived,
					description:
						spec.locked ??
						(at.facts.held.has(key) ? words.actHeld : plan.descriptionOf(key)),
					error: plan.errorOf(key, at),
					seek: seek?.key === key ? seek : undefined,
					leave,
					optional: !derived.required && !byField,
					disabled: plan.denied !== undefined || spec.locked !== undefined,
					value: plan.paintedOf(key) ?? asHeld(within(at.values[key], listed)),
					pick: plan.pickOf(key, choices.get(key), said.none),
					said,
					change:
						plan.record && !hidden
							? changeOf(asHeld(at.base[key]), asHeld(at.values[key]))
							: undefined,
					set,
					commit,
					secret: hidden ? secretOf(key, at) : undefined,
				};
			},
		};
	};
	const fields = specs.flatMap(([key, spec]) =>
		standing.off.has(key) ? [] : [field(key, spec)],
	);

	const others = props.acts ?? [];
	const closed = byField || locked !== undefined;
	return {
		fields,
		groups: props.groups?.map((group) => ({
			title: group.title,
			description: group.description,
			fields: fields.filter((one) => Object.hasOwn(group.fields, one.key)),
			read: isSelection(group.values) ? group.values : undefined,
			empty: group.empty,
		})),
		commit: props.commit,
		bar:
			closed && others.length === 0
				? undefined
				: {
						acts: closed ? [...others] : [...others, submitAct],
						note: byField ? undefined : noted(words, standing.errors),
					},
		read: read ?? (isSelection(values) ? values : undefined),
		state,
		sentAt: (at) => disclosed(plan.make(at).sent) as Partial<InputOf<P>>,
		outer: [mayHere],
		edited: standing.edited,
		conflict: standing.conflict
			? {
					take: () => state.settle("drop"),
					keep: () => state.settle("keep"),
				}
			: undefined,
		locked,
		clear: state.clear,
	};
}

/** What `draw` makes of the input the form's fields make now, again as that changes. */
export function useSentInput<P extends Mutation, R>(
	model: Pick<FormModel<P, unknown>, "state" | "sentAt">,
	draw: (input: Partial<InputOf<P>>) => R,
): R {
	return draw(useFormState(model.state, model.sentAt, sameDeep));
}
