import { FormApi } from "@tanstack/react-form";
import { useRef, useSyncExternalStore } from "react";
import type { Issue } from "../acts.ts";
import { type Held, sameHeld } from "../form.ts";
import { dropSecret, holdSecret, Secret, typedSecret } from "../secret.ts";

/** What a form's field holds: its control's value, or a typed secret's reference. */
export type FieldValue = Held | Secret;

export type FieldValues = Readonly<Record<string, FieldValue | undefined>>;

/** What a form stands at besides its values: what the server refused, which problems show, the field to focus, the secrets being replaced, the revision its base was read at with the `newer` one that arrived since, and whether that is a `conflict` with the viewer's edits. `owed` marks a write whose revision never came back: the next read says it. */
export interface FormFacts {
	readonly refused: readonly Issue[];
	readonly shown: ReadonlySet<string>;
	readonly seek: { key: string } | undefined;
	readonly replacing: ReadonlySet<string>;
	readonly revision: string | undefined;
	readonly newer: string | undefined;
	readonly conflict: boolean;
	readonly owed: boolean;
	/** The fields whose own write is held behind one whose outcome is not known, each with what discards it. */
	readonly held: ReadonlyMap<string, () => void>;
}

export interface FormSnapshot {
	readonly values: FieldValues;
	readonly base: FieldValues;
	readonly facts: FormFacts;
}

const NONE: FormFacts = {
	refused: [],
	shown: new Set(),
	seek: undefined,
	replacing: new Set(),
	revision: undefined,
	newer: undefined,
	conflict: false,
	owed: false,
	held: new Map(),
};

const QUIET = {
	dontValidate: true,
	dontRunListeners: true,
};

export const sameValue = (
	a: FieldValue | undefined,
	b: FieldValue | undefined,
): boolean =>
	a instanceof Secret || b instanceof Secret ? a === b : sameHeld(a, b);

const isDirty = ({ values, base }: FormSnapshot, key: string) =>
	!sameValue(values[key], base[key]);

/** The keys whose field holds a value other than its base. */
export function dirtyKeys(at: FormSnapshot): string[] {
	return [
		...new Set([...Object.keys(at.values), ...Object.keys(at.base)]),
	].filter((key) => isDirty(at, key));
}

/** The one owner of a form's edits, their base and what the form says of them. */
export interface FormState {
	get(): FormSnapshot;
	subscribe(listener: () => void): () => void;
	/** Runs the changes as one. */
	batch(run: () => void): void;
	set(key: string, next: FieldValue | undefined): void;
	/** Holds what a secret field was typed. */
	type(key: string, text: string): void;
	note(facts: Partial<FormFacts>): void;
	/** The record as it is read now: each base that moved takes its untouched field along, and another revision than the form's own is a conflict while the viewer edits. */
	read(next: FieldValues, revision: string | undefined): void;
	/** The write of `sent` stands: each field unchanged since is no longer an edit, of a record its value becoming the base, and otherwise back at its base. */
	acknowledge(
		sent: FieldValues,
		keeps: boolean,
		revision: string | undefined,
	): void;
	/** The write of `sent` may stand: a record next read with those values and no other moved is this form's own write, not a conflict. */
	doubt(sent: FieldValues): void;
	/** Takes the revision that arrived, dropping the edits or keeping them over it. */
	settle(edits: "drop" | "keep"): void;
	clear(): void;
}

export function createFormState(): FormState {
	const form = new FormApi<
		Record<string, FieldValue | undefined>,
		undefined,
		undefined,
		undefined,
		undefined,
		undefined,
		undefined,
		undefined,
		undefined,
		undefined,
		undefined,
		unknown
	>({ defaultValues: {} });
	const listeners = new Set<() => void>();
	let facts = NONE;
	let last: FormSnapshot | undefined;
	let depth = 0;
	let read: FieldValues = {};
	let readRevision: string | undefined;
	let unsure: FieldValues | undefined;

	const baseNow = () =>
		(form.options.defaultValues ?? {}) as Record<
			string,
			FieldValue | undefined
		>;
	const get = () => {
		last ??= { values: form.state.values, base: baseNow(), facts };
		return last;
	};
	const emit = () => {
		last = undefined;
		if (depth === 0) for (const listener of [...listeners]) listener();
	};
	const batch = (run: () => void) => {
		depth++;
		try {
			run();
		} finally {
			depth--;
			emit();
		}
	};
	const put = (key: string, next: FieldValue | undefined) => {
		const was = form.state.values[key];
		if (was instanceof Secret && was !== next) dropSecret(was);
		form.setFieldValue(key, next, QUIET);
		last = undefined;
	};
	const rebase = (moves: FieldValues) => {
		const at = get();
		const follow = Object.keys(moves).filter((key) => !isDirty(at, key));
		form.update({
			...form.options,
			defaultValues: { ...at.base, ...moves },
		});
		last = undefined;
		for (const key of follow)
			if (!sameValue(form.state.values[key], moves[key])) put(key, moves[key]);
	};
	const clear = () => {
		const at = get();
		for (const key of dirtyKeys(at)) put(key, at.base[key]);
		facts = {
			...NONE,
			held: facts.held,
			revision: facts.newer ?? facts.revision,
		};
	};

	return {
		get,
		batch,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		set: (key, next) => batch(() => put(key, next)),
		type(key, text) {
			const was = get().values[key];
			const next = holdSecret(text, was instanceof Secret ? was : undefined);
			batch(() => put(key, next));
		},
		note: (next) =>
			batch(() => {
				facts = { ...facts, ...next };
			}),
		read(next, revision) {
			const moved = Object.fromEntries(
				Object.entries(next).filter(
					([key, value]) => !(key in read) || !sameValue(value, read[key]),
				),
			);
			const arrived = revision !== undefined && revision !== readRevision;
			if (Object.keys(moved).length === 0 && !arrived) return;
			batch(() => {
				const edited = dirtyKeys(get()).length > 0;
				read = { ...read, ...next };
				rebase(moved);
				if (!arrived) return;
				const doubted = unsure;
				unsure = undefined;
				const keys = Object.keys(moved);
				const own =
					doubted !== undefined &&
					keys.length > 0 &&
					keys.every(
						(key) => key in doubted && sameValue(moved[key], doubted[key]),
					);
				if (own)
					facts = {
						...facts,
						refused: facts.refused.filter(
							(issue) => !keys.includes(String(issue.path[0])),
						),
					};
				const first = readRevision === undefined || facts.owed || own;
				readRevision = revision;
				if (revision === facts.revision)
					facts = { ...facts, newer: undefined, conflict: false, owed: false };
				else if (first || !edited)
					facts = {
						...facts,
						revision,
						newer: undefined,
						conflict: false,
						owed: false,
					};
				else facts = { ...facts, newer: revision, conflict: true };
			});
		},
		doubt(sent) {
			unsure = { ...unsure, ...sent };
		},
		acknowledge(sent, keeps, revision) {
			batch(() => {
				unsure = undefined;
				const { values, base } = get();
				const settled = Object.keys(sent).filter((key) =>
					sameValue(values[key], sent[key]),
				);
				const kept: Record<string, FieldValue | undefined> = {};
				for (const [key, value] of Object.entries(sent))
					if (!(value instanceof Secret)) kept[key] = value;
				if (keeps) rebase(kept);
				for (const key of settled)
					if (!keeps || values[key] instanceof Secret) put(key, base[key]);
				facts = {
					...facts,
					replacing: new Set(
						[...facts.replacing].filter((key) => !settled.includes(key)),
					),
					shown: new Set([...facts.shown].filter((key) => !(key in sent))),
					refused: facts.refused.filter(
						(issue) => !(String(issue.path[0]) in sent),
					),
					seek: undefined,
					...(revision === undefined
						? { owed: keeps && facts.revision !== undefined }
						: { revision, newer: undefined, conflict: false, owed: false }),
				};
			});
		},
		settle: (edits) =>
			batch(() => {
				if (edits === "drop") clear();
				else
					facts = {
						...facts,
						revision: facts.newer ?? facts.revision,
						newer: undefined,
						conflict: false,
					};
			}),
		clear: () => batch(clear),
	};
}

/** Whether a secret the form holds can still be sent. */
export function isSpent(value: FieldValue | undefined): boolean {
	return value instanceof Secret && typedSecret(value) === undefined;
}

/** What `select` reads of the form now, drawing again only when that is no longer the `same`. */
export function useFormState<S>(
	state: FormState,
	select: (at: FormSnapshot) => S,
	same: (a: S, b: S) => boolean,
): S {
	const last = useRef<{ state: FormState; value: S }>(undefined);
	const now = () => {
		const value = select(state.get());
		const held = last.current;
		if (held?.state === state && same(held.value, value)) return held.value;
		last.current = { state, value };
		return value;
	};
	return useSyncExternalStore(state.subscribe, now, now);
}
