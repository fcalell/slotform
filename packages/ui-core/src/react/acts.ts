import { use, useEffect, useId, useRef, useState } from "react";
import {
	type AttemptState,
	drew,
	isPlaced,
	isThenable,
	keepSave,
	moreMenu,
	type Offered,
	offered,
	offerOf,
	startAttempt,
} from "../acts.ts";
import type { Act, ActText, Decision, Sent } from "../descriptors.ts";
import type { Mutation, OutputOf } from "../form.ts";
import { stable } from "../plain.ts";
import {
	type Datum,
	type Drawn,
	endedReason,
	isEnded,
	readKey,
	readsOf,
	type Selection,
} from "../read.ts";
import { pressStands } from "../reason.ts";
import { closeSheet, openSheet } from "../sheets.ts";
import type { Tone } from "../tokens.ts";
import { ask } from "./confirm.ts";
import { failedSentence, outcomeOf } from "./failed.ts";
import { type ReadPort, type SendHow, usePort } from "./port.ts";
import { useDrawsFailure, useSelections } from "./read.ts";
import { usePressed } from "./reason.ts";
import { OpenedSheet } from "./sheets.ts";
import { useWords } from "./words.ts";

/** The send of a mutation, `useMutation(api.x.create.mutation())`: its promise resolves with the result, or rejects with the outcome, once the reads its declared writes meet stand refreshed. Sending the same input again after an unknown outcome repeats the same submission rather than making a second. `sent` is the latest send as a read a view draws or `useQuery` observes: idle before it, waiting while it is in flight, failed with its refusal, answered with its result. `how.key` follows the sends made under one key (a record, an attempt), and `how.once` sends a mutation that takes no input once for each key. */
export function useMutation<M extends Mutation>(
	mutation: M,
	how?: SendHowOf<M>,
): Send<M> {
	return usePort().useSend(mutation, how) as Send<M>;
}

type Given<M extends Mutation> =
	M extends Mutation<infer I, unknown>
		? undefined extends I
			? [input?: I]
			: [input: I]
		: never;

type Send<M extends Mutation> = ((
	...input: Given<M>
) => Promise<OutputOf<M>>) & {
	readonly sent: Selection<OutputOf<M>>;
};

type SendHowOf<M extends Mutation> =
	M extends Mutation<infer I, unknown>
		? undefined extends I
			? SendHow
			: Omit<SendHow, "once">
		: never;

/** A control's value as its host draws it: `value` once its read has it, none while `painted` (its read waits, stands still or ended). */
export type Draft<T> = (
	| { painted: false; value: T }
	| { painted: true; value: undefined }
) & {
	/** The read the value is a selection over ended: the control stands with no value and blocked, a change saying so instead of changing. */
	ended: boolean;
	/** How that read ended, while `ended`. */
	endedBy: "failed" | "missing" | undefined;
	change: (next: T, save?: () => unknown) => Promise<void> | undefined;
};

interface Kept<T> {
	key: string | undefined;
	value: T;
}

function draftFor<T>(
	draft: Kept<T> | null,
	key: string | undefined,
): Kept<T> | null {
	return draft && draft.key === key ? draft : null;
}

interface Intent<T> extends Kept<T> {
	seq: number;
}

const NO_INTENTS: readonly Intent<never>[] = [];

export function useDraft<T>(
	value: Datum<T>,
	failed: (error: unknown) => void,
): Draft<T> {
	const port = usePort();
	const [drawn] = useSelections([value] as const);
	const key = readKey(value);
	const [kept, setKept] = useState<Kept<T> | null>(null);
	const [intents, setIntents] = useState<readonly Intent<T>[]>(NO_INTENTS);
	const latest = useRef(0);
	const liveKept = draftFor(kept, key);
	if (kept && !liveKept) setKept(null);
	if (intents.some((intent) => intent.key !== key)) {
		setIntents(intents.filter((intent) => intent.key === key));
	}
	const live = intents.findLast((intent) => intent.key === key) ?? liveKept;
	const change = (next: T, save?: () => unknown): Promise<void> | undefined => {
		const seq = ++latest.current;
		const since = Date.now();
		const saving = save && port.act(save);
		if (!isThenable(saving)) {
			setIntents(NO_INTENTS);
			if (key !== undefined) setKept({ key, value: next });
			return undefined;
		}
		setKept(null);
		setIntents((all) => [...all, { seq, key, value: next }]);
		const reads = readsOf(value);
		keepSave(saving, () => port.reconciled(reads, since), {
			release: () =>
				setIntents((all) => all.filter((intent) => intent.seq > seq)),
			rollback: (error) => {
				setIntents((all) => all.filter((intent) => intent.seq !== seq));
				drew(error);
				if (seq === latest.current) failed(error);
			},
		});
		return Promise.resolve(saving).then(
			() => undefined,
			() => undefined,
		);
	};
	const endedBy =
		!live && drawn.painted && isEnded(drawn.phase) ? drawn.phase : undefined;
	const shown: Draft<T> = live
		? { painted: false, value: live.value, ended: false, endedBy, change }
		: drawn.painted
			? {
					painted: true,
					value: undefined,
					ended: endedBy !== undefined,
					endedBy,
					change,
				}
			: {
					painted: false,
					value: drawn.value as T,
					ended: false,
					endedBy,
					change,
				};
	return shown;
}

export function blocked<T>(
	draft: Draft<T>,
	reason: string | undefined,
	say: (reason: string) => void,
): Draft<T> {
	if (reason === undefined) return draft;
	return {
		...draft,
		change: () => {
			say(reason);
			return undefined;
		},
	};
}

/** The draft a field hosts for its control's save, and the line the save's rejection draws in: the latest save's alone, cleared by the next change. */
export function useFieldDraft<T>(value: Datum<T>): {
	draft: Draft<T>;
	refused: string | undefined;
} {
	const port = usePort();
	const words = useWords();
	const [refused, refuse] = useState<string>();
	const draft = useDraft(value, (error) =>
		refuse(failedSentence(port, words, error)),
	);
	const reason = endedReason(words, draft.endedBy);
	const [pressed, press] = usePressed(reason);
	return {
		draft: blocked(
			{
				...draft,
				change: (next, save) => {
					refuse(undefined);
					return draft.change(next, save);
				},
			},
			reason,
			press,
		),
		refused: refused ?? (pressed ? reason : undefined),
	};
}

export interface Attempt<K> {
	pending: K | undefined;
	failure: { key: K; error: unknown } | undefined;
	attempt: (key: K, onAct: () => unknown) => void;
}

export function useAttempt<K = true>(): Attempt<K> {
	const port = usePort();
	const [state, setState] = useState<AttemptState<K>>({});
	const latest = useRef(0);
	return {
		pending: state.pending,
		failure: state.failure,
		attempt: (key, onAct) => {
			const seq = ++latest.current;
			startAttempt(
				key,
				() => port.act(onAct),
				() => seq === latest.current,
				setState,
			);
		},
	};
}

/** What a platform's toast offers: how the act it reports ended, the act it reports on (`subject`), an act (a route or a retry), a call once it has left, and an `id` under which a later toast replaces it in place. */
export interface ToastOptions {
	tone?: Tone;
	act?: Act;
	onGone?: () => void;
	id?: string;
	subject?: string;
}

/** The calls the act sequence makes of its platform: a toast, its dismissal by id, and the opening of an act's `to`. */
export interface ActPlatform {
	toast(sentence: string, options?: ToastOptions): void;
	dismiss(id: string): void;
	open(href: string): unknown;
}

/** What `attempt` takes: the command (`onAct` or `send`), its wiring (`confirm`, `done`, `to`, `close`, and the `sheet` it opens through `openSheet` instead of running), and the words a `confirm`'s decision draws its act with. */
export type Attemptable = Partial<
	Pick<
		ActText,
		| "confirm"
		| "done"
		| "to"
		| "close"
		| "label"
		| "destructive"
		| "blocked"
		| "subject"
	>
> & {
	onAct?: () => unknown;
	send?: Sent;
	sheet?: unknown;
	/** Reads what the act resolved with: a sentence when it applied only in part, drawn as the act's line with no Retry, in place of its `done`, `to` and `close`. */
	report?: (value: unknown) => string | undefined;
	/** Runs the command its own way, once confirmed: what it answers is the command's result. */
	within?: (command: () => unknown) => unknown;
};

export interface Acting<K> {
	pending: K | undefined;
	holds: boolean;
	/** The latest attempt's failure, in words its outcome proves, why its confirmation could not be shown, or what its `report` said it left undone. */
	line: string | undefined;
	/** Sends the failed act again, offered only for a mutation whose outcome proves repeating it is safe and whose act stands unchanged. */
	retry: (() => Promise<void> | undefined) | undefined;
	/** Runs the act under its key; what it returns settles once a held attempt has, so a Retry that runs it holds its own pending state. */
	attempt(key: K, act: Attemptable): Promise<void> | undefined;
	/** The host names the act each key stands for now, from an effect after every render: a confirmation open for a key is withdrawn once its act is gone, blocked or its terms changed, the confirmed act is the current one, and a retry stands only while its act is unchanged. */
	track(current: (key: K) => Attemptable | undefined): void;
}

class Unshown extends Error {}

class Partly {
	sentence: string;
	constructor(sentence: string) {
		this.sentence = sentence;
	}
}

const noop = (): undefined => undefined;

interface Failure<K> {
	key: K;
	act: Attemptable;
	error: unknown;
}

function termsOf(act: Attemptable): string {
	return stable([
		act.label,
		act.destructive === true,
		act.confirm,
		act.subject,
		act.send?.mutation.path,
		act.send?.input,
		act.to,
	]);
}

function repeatsSafely(port: ReadPort, act: Attemptable, error: unknown) {
	if (act.send === undefined) return false;
	switch (outcomeOf(port, error, true)) {
		case "failed":
		case "refused":
			return port.retries(error);
		case "unknown":
			return port.schemaOf(act.send.mutation.path)?.repeatable === true;
		default:
			return false;
	}
}

/** The act hooks over a platform's toast and route opening: `useAct`, a holder's attempt of its acts, and `useHeldDraft`, a bare control's draft. */
export function createActs(platform: ActPlatform): {
	useAct: <K = true>(where: "line" | "toast") => Acting<K>;
	useHeldDraft: <T>(value: Datum<T>) => Draft<T>;
} {
	function useAct<K = true>(where: "line" | "toast"): Acting<K> {
		const port = usePort();
		const words = useWords();
		const sheet = use(OpenedSheet);
		const [state, setState] = useState<{
			pending?: K;
			failure?: Failure<K>;
			partly?: string;
		}>({});
		const latest = useRef(0);
		const occupied = useRef(false);
		const own = useId();
		const toastOf = (key: K) => `${own}:${stable(key)}`;
		const asking = useRef<{
			key: K;
			terms: string;
			withdraw: () => void;
		} | null>(null);
		const now = useRef<((key: K) => Attemptable | undefined) | undefined>(
			undefined,
		);
		const track = (current: (key: K) => Attemptable | undefined) => {
			now.current = current;
			const open = asking.current;
			if (!open) return;
			const act = current(open.key);
			if (!act || act.blocked !== undefined || termsOf(act) !== open.terms)
				open.withdraw();
		};
		useEffect(() => () => asking.current?.withdraw(), []);
		const sentence = ({ act, error }: Failure<K>) =>
			error instanceof Unshown
				? words.confirmUnshown
				: failedSentence(port, words, error, act.send !== undefined);
		const unchanged = (failure: Failure<K>) => {
			const act = now.current?.(failure.key) ?? failure.act;
			return act.blocked === undefined && termsOf(act) === termsOf(failure.act);
		};
		const work = (act: Attemptable): unknown => {
			const command = () =>
				act.send
					? port.send(act.send.mutation, act.send.input)
					: port.act(act.onAct ?? noop);
			const result = act.within ? act.within(command) : command();
			const finish = () => {
				if (act.done) platform.toast(act.done);
				if (act.close && sheet) closeSheet(sheet.id);
				if (act.to) platform.open(act.to);
			};
			const settled = (value: unknown) => {
				const partly = act.report?.(value);
				if (partly !== undefined) return new Partly(partly);
				finish();
				return value;
			};
			return isThenable(result)
				? Promise.resolve(result).then(settled)
				: settled(result);
		};
		const go = (act: Attemptable): unknown => {
			if (act.sheet) {
				openSheet(act.sheet);
				return undefined;
			}
			return work(act);
		};
		const confirmed = (key: K, act: Attemptable, decision: Decision) => {
			const asked = ask({
				...decision,
				act: { label: act.label ?? words.done, destructive: act.destructive },
			});
			const terms = termsOf(act);
			asking.current = { key, terms, withdraw: asked.withdraw };
			return asked.answer.then((answer) => {
				asking.current = null;
				if (answer === "unshown") throw new Unshown();
				if (answer === "declined") return undefined;
				const standing = now.current?.(key) ?? act;
				if (standing.blocked !== undefined || termsOf(standing) !== terms)
					return undefined;
				return go(standing);
			});
		};
		const retryOf = (failure: Failure<K>) =>
			repeatsSafely(port, failure.act, failure.error)
				? () =>
						unchanged(failure) ? attempt(failure.key, failure.act) : undefined
				: undefined;
		const failed = (failure: Failure<K>) => {
			drew(failure.error);
			if (isPlaced(failure.error)) return undefined;
			if (where === "line") return failure;
			const retry = retryOf(failure);
			platform.toast(sentence(failure), {
				tone: "failed",
				act: retry ? { label: words.retry, onAct: retry } : undefined,
				id: toastOf(failure.key),
				subject: failure.act.label,
			});
			return undefined;
		};
		const attempt = (key: K, act: Attemptable): Promise<void> | undefined => {
			if (occupied.current) return undefined;
			occupied.current = true;
			const seq = ++latest.current;
			const settle = (failure?: Failure<K>, partly?: string) => {
				occupied.current = false;
				if (seq === latest.current)
					setState(failure ? { failure } : partly ? { partly } : {});
			};
			let result: unknown;
			try {
				result = act.confirm ? confirmed(key, act, act.confirm) : go(act);
			} catch (error) {
				settle(failed({ key, act, error }));
				return undefined;
			}
			const succeeded = (value: unknown) => {
				const partly = value instanceof Partly ? value.sentence : undefined;
				if (where === "toast") {
					if (partly === undefined) platform.dismiss(toastOf(key));
					else
						platform.toast(partly, {
							tone: "failed",
							id: toastOf(key),
							subject: act.label,
						});
				}
				settle(undefined, where === "line" ? partly : undefined);
			};
			if (!isThenable(result)) {
				succeeded(result);
				return undefined;
			}
			setState({ pending: key });
			return Promise.resolve(result).then(succeeded, (error: unknown) =>
				settle(failed({ key, act, error })),
			);
		};
		const { pending, failure, partly } = state;
		return {
			pending,
			holds: pending !== undefined,
			line: failure ? sentence(failure) : partly,
			retry: failure && unchanged(failure) ? retryOf(failure) : undefined,
			attempt,
			track,
		};
	}

	function useHeldDraft<T>(value: Datum<T>): Draft<T> {
		const port = usePort();
		const words = useWords();
		const draft = useDraft(value, (error) =>
			platform.toast(failedSentence(port, words, error), { tone: "failed" }),
		);
		const reason = endedReason(words, draft.endedBy);
		const [saidUnder, setSaid] = useState<string>();
		const said = pressStands(reason, saidUnder);
		return blocked(draft, reason, (sentence) => {
			if (said) return;
			setSaid(sentence);
			platform.toast(sentence, {
				tone: "failed",
				onGone: () => setSaid(undefined),
			});
		});
	}

	return { useAct, useHeldDraft };
}

function useOffered<T>(given: readonly [Offered<T>]): readonly [Drawn<T>];
function useOffered<T>(given: readonly Offered<T>[]): readonly Drawn<T>[];
function useOffered<T>(given: readonly Offered<T>[]) {
	const whole = given.map((one) => offered(one));
	useDrawsFailure(whole);
	return useSelections(whole);
}

/** A host's act as a region takes it (a constant, a selection of it, or a constant whose `label` or `blocked` is a selection), as it draws: `offerOf` over its read, whose failure the host draws. */
export function useOffer<A extends { blocked?: string }>(
	act: Offered<A | undefined>,
) {
	const [offer] = useOffered([act]);
	return offerOf(useWords(), offer);
}

/** A host's acts in a row (a bar's), each as `useOffer` draws one: one read's wait or failure paints or ends its own act only. */
export function useOffers<A extends { blocked?: string }>(
	acts: readonly Offered<A>[],
) {
	const words = useWords();
	return useOffered<A>(acts).map((one) => offerOf<A>(words, one));
}

/** A host's more menu as a region takes it (a list, a selection of it, or a list whose items' `label` or `blocked` are selections), as it draws: `moreMenu` over its read, whose failure the host draws. */
export function useMoreMenu<E>(more: Offered<readonly E[] | undefined>) {
	const [menu] = useOffered([more]);
	return moreMenu(useWords(), menu);
}
