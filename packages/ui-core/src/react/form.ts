import { useEffect, useRef, useState } from "react";
import { drew, type Issue, placed } from "../acts.ts";
import type {
	Act,
	ChangeKind,
	Keyed,
	Option,
	OptionGroup,
	PickedFile,
	Run,
	Runs,
} from "../descriptors.ts";
import {
	type Can,
	changedSince,
	changeOf,
	type Derived,
	derive,
	emptied,
	type FieldOptions,
	type FieldSpec,
	type FormFields,
	type FormGroupOf,
	type FormSubmit,
	firstRefused,
	formInput,
	type Held,
	type InputOf,
	invalidReason,
	isEmpty,
	keyedOptions,
	leftWith,
	type Mutation,
	markedRuns,
	type OutputOf,
	type PickWords,
	pickWords,
	readPicked,
	requiredReason,
	standsUnder,
	toInput,
	toShown,
} from "../form.ts";
import { groupsOf, isGrouped, type PickOptions } from "../pick.ts";
import { type Datum, isSelection, type Selection } from "../read.ts";
import { registeredScope } from "../scope.ts";
import type { ActPlatform } from "./acts.ts";
import { failedSentence } from "./failed.ts";
import { usePort } from "./port.ts";
import { useSelections } from "./read.ts";
import { useWords } from "./words.ts";

type Edits = Readonly<Record<string, Held>>;
type Values = Readonly<Record<string, unknown>>;
type Spec = FieldSpec<unknown, Values, Datum<string>>;
type Choices = Datum<PickOptions<string>>;

interface FormModelBase<P extends Mutation, A> {
	/** The mutation the form submits, `api.x.create.mutation()`: its input schema gives every field its control, its optionality and its issue line. */
	act: P;
	/** The input keys the screen supplies (a scope id, a record id): sent with the input, never drawn. */
	given?: Partial<InputOf<P>>;
	/** The fields' first values (a form about a record), a selection paints the controls until its read lands. */
	values?: Datum<Partial<InputOf<P>>>;
	/** How the form commits: `submit` (the default) sends every field from the bar, `field` has no bar and each field sends itself. */
	commit?: "submit" | "field";
	/** The submit act's words and what follows it. */
	submit?: FormSubmit;
	/** Called with the output once the procedure resolves and the input it was sent; a promise it returns keeps the submit pending until it settles. */
	onDone?: (output: OutputOf<P>, input: InputOf<P>) => unknown;
	/** Other acts in the form's bar, each keyed, beside its submit, which is the bar's primary (a Cancel). */
	acts?: readonly A[];
	/** What the caller must be allowed to do to submit, as an ability's `[action, subject]`: a caller who may not stands the fields disabled and the submit blocked. */
	can?: Can;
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

/** One field as its platform draws it: its spec and derivation, what it says and holds, and the calls its control makes. */
export interface FieldModel {
	/** The input key the field draws. */
	key: string;
	/** The field's spec as the props give it. */
	spec: Spec;
	/** What the procedure's input schema says of the key. */
	derived: Derived;
	/** Under the control: the `locked` reason, else the field's description once it lands. */
	description: string | undefined;
	/** The server's refusal of the value, else the typed text's own issue once the viewer has typed it and left the field. */
	error: Run | Runs | undefined;
	/** Set afresh when a refusal names this field first in the fields' order: the platform hands its control focus, once per refusal. */
	seek: object | undefined;
	/** The viewer left the field: its typed text's own issue stands from then on. */
	leave: () => void;
	/** The field may be left empty and says so (never in a form that commits by field). */
	optional: boolean;
	/** The field stands inert: the caller may not submit, or the field is `locked`. */
	disabled: boolean;
	/** What the control holds; a selection of the form's values paints it until its read lands. */
	value: Datum<Held | undefined>;
	/** How the field's pick draws and its choices, flat or under group labels, each value the key the field holds: a `list` or `segments` field's at hand, a pick of `several`'s, or a pick of `one`'s with the empty choice first on a field that may be left empty. */
	pick:
		| { as: "list" | "segments"; options: PickOptions<string> }
		| { as: "several"; options: Choices }
		| { as: "one"; options: Datum<PickOptions<string | null>> };
	/** What a pick reads while it holds nothing. */
	said: PickWords;
	/** Where the field stands against its first value, `undefined` where it holds it: its change mark. */
	change: ChangeKind | undefined;
	/** The viewer's change. */
	set: (next: Held) => unknown;
	/** The field's own send, in a form that commits by field: it returns the save's promise for the field to hold. */
	commit: ((next: Held) => unknown) | undefined;
	/** A saved secret's masked form and its Replace and Remove; undefined for any other field. */
	saved:
		| {
				tail: string;
				label: string;
				replacing: boolean;
				replace: () => void;
				remove: () => Promise<unknown>;
		  }
		| undefined;
}

/** One run of a form's fields: a group of the props. */
export interface GroupModel<E> {
	title: string | undefined;
	description: string | undefined;
	fields: readonly FieldModel[];
	/** The group's frame read: its `values` where they are a selection. */
	read: Selection<unknown> | undefined;
	/** The fields' sentence when that read is empty. */
	empty: E | undefined;
}

/** A form's model: its fields, its bar, its read, the input the fields make now, the reads the bar paints under besides the form's own, and `clear`, which drops the viewer's edits and the refusals they drew. */
export interface FormModel<P extends Mutation, A, E = never> {
	/** Every field in the order it stands. */
	fields: readonly FieldModel[];
	/** The props' groups, each with its fields; undefined on a form of `fields`. */
	groups: readonly GroupModel<E>[] | undefined;
	/** How the form commits. */
	commit: "submit" | "field" | undefined;
	/** The bar's acts, the submit keyed `submit` and primary, and `onBlocked`, which the platform's bar calls on a press of the blocked submit (a pointer, Enter, a tap): every field is left, so each typed field's own issue stands, and the first field the blocked reason names stands refused with it and takes focus. */
	bar:
		| { acts: (A | Keyed<Act>)[]; onBlocked: (() => void) | undefined }
		| undefined;
	/** The form's frame: its `read`, else a selection of its `values`. */
	read: Selection<unknown> | undefined;
	/** The input the fields make now: `given` and every field that holds a value, as the procedure would take them, a file as the picked file. */
	sent: Partial<InputOf<P>>;
	/** The reads the bar paints under besides the form's own: the ability `can` asks. */
	outer: readonly unknown[];
	/** A field holds a value other than its first: what a leave asks about. A value put back is no edit. */
	edited: boolean;
	/** Drops the viewer's edits and the refusals they drew. */
	clear: () => void;
}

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

/** The model of a form over its procedure. */
export function useFormModel<P extends Mutation, A, E = never>(
	props: FormModelProps<P, A, E> | undefined,
	stays: boolean,
	platform: Pick<ActPlatform, "toast">,
): FormModel<P, A, E> | { clear: () => void; fields?: undefined } {
	const port = usePort();
	const words = useWords();
	const send = port.useSend<InputOf<P>, OutputOf<P>>(props?.act);
	const [draft, setDraft] = useState<Edits>({});
	const now = useRef(draft);
	useEffect(() => {
		now.current = draft;
	});
	const [refused, setRefused] = useState<readonly Issue[]>([]);
	const [seek, setSeek] = useState<{ key: string }>();
	const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
	const [replacing, setReplacing] = useState<readonly string[]>([]);
	const startOver = (kept: ReadonlySet<string>) => {
		setDraft((all) =>
			Object.fromEntries(Object.entries(all).filter(([key]) => kept.has(key))),
		);
		setRefused([]);
		setReplacing([]);
		setLeft(new Set());
		setSeek(undefined);
	};
	const clear = () => startOver(new Set());
	const can = props?.can;
	const organizationId = registeredScope().organizationId;
	const may = can && port.may(organizationId, can);
	const mayHere = may
		? may.select((yes) => (yes ? (true as const) : words.denied))
		: true;
	const [loaded, allowed] = useSelections([props?.values, mayHere] as const);
	const groupLoaded = useSelections(
		(props?.groups ?? []).map((group) => group.values),
	);
	const described = useSelections(
		(props?.groups ?? [{ fields: props?.fields }])
			.flatMap((group) =>
				Object.entries((group.fields ?? {}) as Record<string, Spec>),
			)
			.map(([, spec]) => spec.description),
	);
	if (!props) return { clear };

	const { act, given, values, submit, onDone, read } = props;
	const byField = props.commit === "field";
	const { path } = act;
	const entry = port.schemaOf(path);
	if (!entry) {
		throw new Error(`Form: no schema for ${path}; run \`slotform generate\``);
	}
	if (entry.kind !== "mutation" || !entry.input) {
		throw new Error(`Form: ${path} is not a mutation over an object`);
	}
	const { input: schema } = entry;
	const form = naming(path, () => formInput(schema));
	const input = form.schema;
	const groupOf = new Map<string, number>();
	props.groups?.forEach((group, at) => {
		if (group.values === undefined) return;
		for (const key of Object.keys(group.fields)) groupOf.set(key, at);
	});
	const valuesOf = (key: string): Datum<unknown> => {
		const at = groupOf.get(key);
		return at === undefined ? values : props.groups?.[at]?.values;
	};
	const firstOf = (key: string): unknown => {
		const at = groupOf.get(key);
		const drawn = at === undefined ? loaded : groupLoaded[at];
		return drawn === undefined || drawn.painted
			? undefined
			: (drawn.value as Values | undefined)?.[key];
	};
	const denied =
		allowed.painted || allowed.value === true
			? undefined
			: String(allowed.value);

	const groups = props.groups ?? [{ title: undefined, fields: props.fields }];
	const specs = groups.flatMap((group) =>
		Object.entries(group.fields as Record<string, Spec>),
	);
	const specOf = new Map(specs);
	const given_ = (given ?? {}) as Values;
	const named = new Set<string>(
		specs.flatMap(([, spec]) => (spec.name ? [spec.name] : [])),
	);
	const shown = new Map<string, Derived>();
	for (const [key, spec] of specs) {
		naming(`${path}.${key}`, () => {
			if (spec.name !== undefined && !input.properties?.[spec.name]) {
				throw new Error(
					`names "${spec.name}" for the file's name, which the input lacks`,
				);
			}
			const by = form.only.get(key)?.by;
			if (by !== undefined && specOf.has(by) && !shown.has(by)) {
				throw new Error(`stands before "${by}", the key that switches it`);
			}
			shown.set(
				key,
				derive(input, key, spec.control, spec.options !== undefined),
			);
		});
	}
	for (const key of input.required ?? []) {
		if (
			key === entry.scope ||
			key in given_ ||
			named.has(key) ||
			shown.has(key)
		) {
			continue;
		}
		throw new Error(
			byField
				? `Form: ${path} commits by field, so it needs "${key}" given`
				: `Form: ${path} needs "${key}": make it a field or give it`,
		);
	}

	const within = (
		value: Held | undefined,
		among: Choices | undefined,
	): Held | undefined => {
		if (value === undefined || value === null || isSelection(among) || !among) {
			return value;
		}
		const keys = groupsOf(among).flatMap((group) =>
			group.options.map((option) => option.value),
		);
		const has = (one: string) => keys.includes(one);
		if (typeof value === "string") return has(value) ? value : undefined;
		return Array.isArray(value) ? value.filter(has) : value;
	};
	const holds = (key: string, held: Edits): Held | undefined => {
		const derived = shown.get(key);
		if (!derived) return undefined;
		if (key in held) return held[key];
		return derived.control === "secret"
			? undefined
			: toShown(derived, firstOf(key));
	};
	const savedOf = (key: string, derived: Derived): string | undefined => {
		const first = firstOf(key);
		return derived.control === "secret" &&
			!derived.required &&
			typeof first === "string" &&
			first !== ""
			? first
			: undefined;
	};
	const order = [...shown.keys()];
	const press = () => {
		setLeft((all) => leftWith(all, order));
		if (denied !== undefined) return;
		const key = order.find((one) => reasons.has(one));
		const message = key === undefined ? undefined : reasons.get(key);
		if (key === undefined || message === undefined) return;
		setRefused([{ path: [key], message }]);
		setSeek({ key });
	};
	const clearRefused = (key: string) =>
		setRefused((all) => all.filter((issue) => issue.path[0] !== key));

	const make = (held: Edits) => {
		const reasons = new Map<string, string>();
		const sent: Record<string, unknown> = { ...given_ };
		const wrong = new Map<string, string>();
		const choices = new Map<string, Choices>();
		const off = new Set<string>();
		for (const [key, derived] of shown) {
			const spec = specOf.get(key);
			if (!standsUnder(form, key, sent) || (spec?.when && !spec.when(sent))) {
				off.add(key);
				continue;
			}
			const listed = spec?.options;
			const narrowed = typeof listed === "function";
			if (narrowed) {
				choices.set(key, keyedOf(listed(sent)));
			} else if (listed) {
				choices.set(key, keyedOf(listed));
			}
			let value = narrowed
				? within(holds(key, held), choices.get(key))
				: holds(key, held);
			if (
				value === undefined &&
				derived.control === "switch" &&
				derived.required
			) {
				value = false;
			}
			if (
				derived.control === "secret" &&
				!(key in held) &&
				savedOf(key, derived) !== undefined
			) {
				continue;
			}
			if (value === undefined || isEmpty(derived, value)) {
				if (derived.nullable) sent[key] = null;
				else if (derived.required) {
					reasons.set(
						key,
						requiredReason(
							words,
							specOf.get(key)?.label ?? key,
							derived.control === "pick" || derived.control === "file",
						),
					);
				}
				continue;
			}
			const made = toInput(derived, value, words);
			if (made === "invalid") {
				reasons.set(key, invalidReason(words, specOf.get(key)?.label ?? key));
				continue;
			}
			if ("issue" in made) {
				wrong.set(key, made.issue);
				if (left.has(key)) reasons.set(key, made.issue);
				continue;
			}
			sent[key] = made.value;
		}
		return { reasons, sent, wrong, choices, off };
	};
	const { reasons, sent, wrong, choices, off } = make(draft);
	const change = (key: string, next: Held) => {
		const held = { ...draft, [key]: next };
		setDraft(held);
		clearRefused(key);
	};

	const wire = async (made: Record<string, unknown>): Promise<InputOf<P>> => {
		const out = { ...made };
		for (const [key, derived] of shown) {
			const file = out[key] as PickedFile | undefined;
			if (derived.control === "file" && file) {
				out[key] = await readPicked(file, derived.base64);
				const name = specOf.get(key)?.name;
				if (name) out[name] = file.name;
			}
		}
		return out as InputOf<P>;
	};

	const commitField = async (key: string, derived: Derived, next: Held) => {
		const made: Record<string, unknown> = { ...given_ };
		if (isEmpty(derived, next)) {
			const empty = emptied(derived);
			if (empty === "required") {
				throw new Error(
					requiredReason(words, specOf.get(key)?.label ?? key, false),
				);
			}
			if (empty !== "absent") made[key] = empty.value;
		} else {
			const one = toInput(derived, next, words);
			if (one === "invalid") {
				throw new Error(invalidReason(words, specOf.get(key)?.label ?? key));
			}
			if ("issue" in one) {
				setRefused([{ path: [key], message: one.issue }]);
				return undefined;
			}
			made[key] = one.value;
		}
		const input = await wire(made);
		const output = await send(input);
		setReplacing((all) => all.filter((each) => each !== key));
		if (!isSelection(valuesOf(key))) {
			setDraft((all) => ({ ...all, [key]: next }));
		}
		if (submit?.done) platform.toast(submit.done);
		onDone?.(output, input);
		return output;
	};
	const commitCaught = async (key: string, derived: Derived, next: Held) => {
		try {
			await commitField(key, derived, next);
		} catch (error) {
			drew(error);
			setRefused([
				{ path: [key], message: failedSentence(port, words, error) },
			]);
		}
	};

	const removeSecret = async (key: string, derived: Derived) => {
		const input = await wire({
			...given_,
			[key]: derived.nullable ? null : "",
		});
		const output = await send(input);
		setReplacing((all) => all.filter((each) => each !== key));
		setDraft((all) =>
			Object.fromEntries(Object.entries(all).filter(([each]) => each !== key)),
		);
		clearRefused(key);
		onDone?.(output, input);
		return output;
	};

	const saying = (key: string): string | undefined => {
		const at = specs.findIndex(([each]) => each === key);
		const said = described[at];
		return said === undefined || said.painted ? undefined : said.value;
	};

	const initial = (key: string, derived: Derived): Datum<Held | undefined> => {
		const source = valuesOf(key);
		return isSelection(source)
			? (source as Selection<Values | undefined>).select((all) =>
					derived.control === "secret"
						? undefined
						: toShown(derived, all?.[key]),
				)
			: derived.control === "secret"
				? undefined
				: toShown(derived, firstOf(key));
	};

	const field = (key: string, spec: Spec): FieldModel[] => {
		const derived = shown.get(key);
		if (!derived || off.has(key)) return [];
		const held = key in draft ? draft[key] : initial(key, derived);
		const value =
			typeof spec.options === "function"
				? within(held as Held | undefined, choices.get(key))
				: held;
		const said = refused.find((issue) => issue.path[0] === key)?.message;
		const error =
			said !== undefined
				? markedRuns(said)
				: key in draft && left.has(key)
					? wrong.get(key)
					: undefined;
		const file = derived.control === "file";
		const caught =
			file || derived.control === "lines" || derived.control === "json";
		const set = (next: Held) =>
			byField && !file
				? caught
					? clearRefused(key)
					: undefined
				: change(key, next);
		const commit = byField
			? (next: Held) =>
					caught
						? commitCaught(key, derived, next)
						: commitField(key, derived, next)
			: undefined;
		const saved = savedOf(key, derived);
		const pick = pickWords(
			{ required: derived.required, empty: spec.empty },
			words,
		);
		return [
			{
				key,
				spec,
				derived,
				description: spec.locked ?? saying(key),
				error,
				seek: seek?.key === key ? seek : undefined,
				change:
					key in draft
						? changeOf(derived, holds(key, {}), draft[key])
						: undefined,
				leave: () => setLeft((all) => leftWith(all, [key])),
				optional: !derived.required && !byField,
				disabled: denied !== undefined || spec.locked !== undefined,
				value,
				pick: pickOf(derived, spec, choices.get(key), pick.none),
				said: pick,
				set,
				commit,
				saved:
					saved === undefined
						? undefined
						: {
								tail: saved.slice(-4),
								label: spec.label,
								replacing: replacing.includes(key),
								replace: () => setReplacing((all) => [...all, key]),
								remove: () => removeSecret(key, derived),
							},
			},
		];
	};
	const fields = specs.flatMap(([key, spec]) => field(key, spec));

	const onAct = async () => {
		const snapshot = draft;
		const unseen = order.find((one) => wrong.has(one) && !left.has(one));
		if (unseen !== undefined) {
			press();
			const error = new Error(wrong.get(unseen));
			placed(error);
			throw error;
		}
		try {
			const input = await wire(sent);
			const output = await send(input);
			await onDone?.(output, input);
			if (stays && submit?.to === undefined)
				startOver(changedSince(shown, snapshot, now.current));
			return output;
		} catch (error) {
			const changed = changedSince(shown, snapshot, now.current);
			const standing = port
				.issues(error)
				.filter((issue) => !changed.has(String(issue.path[0])));
			if (standing.length > 0) {
				setRefused(standing);
				const key = firstRefused(fields, standing);
				if (key !== undefined) setSeek({ key });
				drew(error);
				if (standing.every((issue) => shown.has(String(issue.path[0]))))
					placed(error);
			}
			throw error;
		}
	};

	const fieldsOf = (keys: readonly string[]) =>
		fields.filter((one) => keys.includes(one.key));

	const others = props.acts ?? [];
	const submitAct = {
		...submit,
		key: "submit",
		primary: true as const,
		label: submit?.label ?? words.save,
		blocked: denied ?? order.map((key) => reasons.get(key)).find(Boolean),
		onAct,
	};
	const bar =
		byField && others.length === 0
			? undefined
			: {
					acts: byField ? [...others] : [...others, submitAct],
					onBlocked: byField ? undefined : press,
				};
	return {
		fields,
		groups: props.groups?.map((group) => ({
			title: group.title,
			description: group.description,
			fields: fieldsOf(Object.keys(group.fields)),
			read: isSelection(group.values) ? group.values : undefined,
			empty: group.empty,
		})),
		commit: props.commit,
		bar,
		read: read ?? (isSelection(values) ? values : undefined),
		sent: sent as Partial<InputOf<P>>,
		outer: [mayHere],
		edited: fields.some((one) => one.change !== undefined),
		clear,
	};
}
