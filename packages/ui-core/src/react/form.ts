import { useSelector, useForm as useTanStackForm } from "@tanstack/react-form";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { type Issue, placed, Withdrawn } from "../acts.ts";
import type { Mutation } from "../form.ts";
import { stable } from "../plain.ts";
import { recoveringDraft } from "./failed.ts";
import { type Submitting, usePort } from "./port.ts";
import { useWords } from "./words.ts";

/** Send the reviewed input through the current act, passing the answering act's listener when resuming after confirmation. */
export type FormSend = <I, O>(
	mutation: Mutation<I, O>,
	input: NoInfer<I>,
	held?: Submitting["held"],
) => Promise<O>;

type Field<T> = keyof T & string;
type FieldIssue<T> = { field: Field<T>; message: string };

interface FormOptions<T extends object, P extends object> {
	/** Initial non-sensitive fields. Name every field at mount, even if its value is undefined. */
	defaultValues: T;
	/** Fields held only in React, never given to the form library. */
	privateValues?: P & Record<keyof T & keyof P, never>;
	/** Return a blocking reason or ordered ordinary-field issues. The first issue blocks submission and each edited field shows its first message. */
	validate?: (
		values: Readonly<T>,
	) => string | readonly FieldIssue<T>[] | undefined;
	/** The non-sensitive destination or subject whose change invalidates a submission. */
	subject?: unknown;
	/** Map an operation issue to an active control, or return nothing to leave it to the act. Defaults to exact field names. */
	mapIssue?: (
		issue: Issue,
		error: unknown,
		values: Readonly<T>,
	) => FieldIssue<T & P> | undefined;
}

interface SubmitOptions {
	/** A reason from private inputs or external data, after the draft validates. */
	blocked?: string;
	/** Run the workflow for this press, using send for the reviewed mutation. */
	onSubmit: (context: { send: FormSend }) => unknown;
}

interface FormState<T> {
	/** Current ordinary and private values. */
	values: Readonly<T>;
	/** Apply related edits together and invalidate any other fields' dependent errors. */
	setValues: (patch: Partial<T>, clearErrors?: readonly Field<T>[]) => void;
	/** Bind one controlled field, including the first refused field's focus request. */
	getFieldProps: <K extends Field<T>>(
		name: K,
	) => {
		value: T[K];
		onChange: (value: T[K]) => void;
		wrong: string | undefined;
		focus: boolean;
	};
	/** Bind the submission to a Slotform act, which owns pending and recovery. */
	getSubmitProps: (options: SubmitOptions) => {
		subject: string;
		blocked: string | undefined;
		onAct: () => Promise<void>;
	};
}

/** Edit a typed draft. Spread getFieldProps(name) on controls and getSubmitProps({ onSubmit }) on the submitting act. */
export function useForm<
	T extends object,
	P extends object = Record<never, never>,
>({
	defaultValues,
	privateValues,
	validate,
	subject,
	mapIssue,
}: FormOptions<T, P>): FormState<T & P> {
	type Values = T & P;
	const port = usePort();
	const words = useWords();
	const caller = port.useCaller(null).generation;
	const identity = stable([caller, subject]);
	const [initial] = useState(defaultValues);
	const check = ({ value }: { value: T }) => {
		const result = validate?.(value);
		return typeof result === "string" || result?.length ? result : undefined;
	};
	const form = useTanStackForm({
		defaultValues: initial,
		validators: { onMount: check, onChange: check },
	});
	const fields = useSelector(form.store, (state) => state.values);
	const invalid = useSelector(form.store, (state) => state.errors[0]);
	const meta: Readonly<Record<string, { isTouched: boolean } | undefined>> =
		useSelector(form.store, (state) => state.fieldMeta);
	const issues = typeof invalid === "string" ? undefined : invalid;
	const [secrets, setSecrets] = useState<P | undefined>(privateValues);
	const values = Object.assign({}, fields, secrets);
	const [errors, setErrors] = useState(() => new Map<string, string>());
	const [focus, setFocus] = useState<string>();
	const [revision, setRevision] = useState(0);
	const token = `${useId()}:${revision}`;
	const [stop, setStop] = useState<{
		token: string;
		reason: "actUnknown" | "actApplied";
	}>();
	const stopped = stop?.token === token ? words[stop.reason] : undefined;
	const live = useRef<{
		token: string;
		pending: Promise<unknown> | undefined;
		recover: (() => Promise<never>) | undefined;
	}>(undefined);
	useLayoutEffect(() => {
		if (stopped !== undefined) return;
		live.current = { token, pending: undefined, recover: undefined };
		return () => {
			live.current = undefined;
		};
	}, [token, stopped]);
	const [previous, setPrevious] = useState(identity);
	if (previous !== identity) {
		setPrevious(identity);
		setRevision(revision + 1);
		setErrors(new Map());
		setFocus(undefined);
	}

	const setValues: FormState<Values>["setValues"] = (
		patch,
		clearErrors = [],
	) => {
		const hidden: Record<string, unknown> = {};
		const update = form.setFieldValue as (
			key: string,
			value: unknown,
			options: { dontValidate: true },
		) => void;
		let edited = false;
		live.current = undefined;
		setRevision((value) => value + 1);
		for (const [key, value] of Object.entries<unknown>(patch)) {
			if (secrets && Object.hasOwn(secrets, key)) hidden[key] = value;
			else if (Object.hasOwn(initial, key)) {
				update(key, () => value, { dontValidate: true });
				edited = true;
			} else throw new Error(`Unknown form field: ${key}`);
		}
		if (edited) void form.validate("change");
		if (Object.keys(hidden).length)
			setSecrets((before) => before && { ...before, ...hidden });
		setFocus(undefined);
		setErrors((before) => {
			if (!before.size) return before;
			const after = new Map(before);
			for (const name of [...Object.keys(patch), ...clearErrors])
				after.delete(name);
			return after;
		});
	};

	const getSubmitProps = ({ blocked, onSubmit }: SubmitOptions) => {
		const reason =
			stopped ??
			(typeof invalid === "string"
				? invalid
				: (issues?.[0]?.message ?? blocked));
		const stands = () =>
			live.current?.token === token &&
			port.generation(null) === caller &&
			reason === undefined;
		const onAct = async () => {
			const draft = live.current;
			if (!draft || !stands() || check({ value: fields }) !== undefined)
				throw new Withdrawn();
			if (draft.pending) {
				await draft.pending;
				return;
			}
			setErrors(new Map());
			setFocus(undefined);
			const held = port.heldBy();
			const hold = async <R>(work: Promise<R>) => {
				draft.pending = work;
				try {
					return await work;
				} finally {
					draft.pending = undefined;
				}
			};
			let started = draft.recover !== undefined;
			const fail = (error: unknown): never => {
				if (!stands()) throw error;
				const outcome = started && port.outcome(error);
				if (outcome === "unknown" || outcome === "applied") {
					draft.recover = outcome === "unknown" ? port.check(error) : undefined;
					if (draft.recover && typeof error === "object" && error !== null)
						recoveringDraft.add(error);
					if (!draft.recover) {
						live.current = undefined;
						setStop({
							token,
							reason: outcome === "unknown" ? "actUnknown" : "actApplied",
						});
					}
					throw error;
				}
				if (outcome) draft.recover = undefined;
				const found = new Map<string, string>();
				let complete = true;
				for (const issue of port.issues(error)) {
					const [name] = issue.path;
					let mapped: { field: string; message: string } | undefined;
					if (mapIssue) mapped = mapIssue(issue, error, fields);
					else if (
						issue.path.length === 1 &&
						typeof name === "string" &&
						Object.hasOwn(values, name)
					)
						mapped = { field: name, message: issue.message };
					if (!mapped) complete = false;
					else if (!found.has(mapped.field))
						found.set(mapped.field, mapped.message);
				}
				if (found.size) {
					if (complete) placed(error);
					setErrors(found);
					setFocus(found.keys().next().value);
				}
				throw error;
			};
			if (draft.recover) return hold(draft.recover().catch(fail));
			let submitting = true;
			const send: FormSend = async <I, O>(
				mutation: Mutation<I, O>,
				input: I,
				listener = held,
			) => {
				if (!stands() || draft.recover || (!submitting && draft.pending))
					throw new Withdrawn();
				started = true;
				const sent = port
					.send(mutation, input, { stands, held: listener })
					.catch(fail) as Promise<O>;
				return submitting ? sent : hold(sent);
			};
			try {
				await hold(Promise.resolve(onSubmit({ send })));
			} catch (error) {
				if (!started) fail(error);
				throw error;
			} finally {
				submitting = false;
			}
		};
		return { subject: token, blocked: reason, onAct };
	};

	return {
		values,
		setValues,
		getFieldProps: (name) => ({
			value: values[name],
			onChange: (value) => {
				const patch: Partial<Values> = {};
				patch[name] = value;
				setValues(patch);
			},
			wrong:
				errors.get(name) ??
				(meta[name]?.isTouched
					? issues?.find((issue) => issue.field === name)?.message
					: undefined),
			focus: focus === name,
		}),
		getSubmitProps,
	};
}
