import { use, useRef, useState } from "react";
import {
	type AttemptState,
	afterRun,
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
import type { Act } from "../descriptors.ts";
import type { Mutation, OutputOf } from "../form.ts";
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
import { failedSentence } from "./failed.ts";
import { type SendHow, usePort } from "./port.ts";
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

/** What a platform's toast offers: how the act it reports ended, an act (a route or a retry), and a call once it has left. */
export interface ToastOptions {
	tone?: Tone;
	act?: Act;
	onGone?: () => void;
}

/** The two calls the act sequence makes of its platform: a toast, and the opening of an act's `to`. */
export interface ActPlatform {
	toast(sentence: string, options?: ToastOptions): void;
	open(href: string): unknown;
}

/** What `attempt` takes: the `onAct`, its wiring (`confirm`, `done`, `to`, `close`, and the `sheet` it opens through `openSheet` instead of running), and the label and `destructive` a `confirm`'s decision draws its act with. */
export type Attemptable = Partial<
	Pick<
		Act,
		"onAct" | "confirm" | "done" | "to" | "close" | "label" | "destructive"
	>
> & { sheet?: unknown };

export interface Acting<K> {
	pending: K | undefined;
	holds: boolean;
	line: string | undefined;
	attempt(key: K, act: Attemptable): void;
}

/** The act hooks over a platform's toast and route opening: `useAct`, a holder's attempt of its acts, and `useHeldDraft`, a bare control's draft. */
export function createActs(platform: ActPlatform): {
	useAct: <K = true>(where: "line" | "toast") => Acting<K>;
	useHeldDraft: <T>(value: Datum<T>) => Draft<T>;
} {
	function useAct<K = true>(where: "line" | "toast"): Acting<K> {
		const port = usePort();
		const words = useWords();
		const attempt = useAttempt<K>();
		const sheet = use(OpenedSheet);
		const { pending, failure } = attempt;
		const occupied = useRef(false);
		const work = (act: Attemptable): unknown => {
			const result = act.onAct?.();
			const finish = () => {
				if (act.done) platform.toast(act.done);
				if (act.close && sheet) closeSheet(sheet.id);
				if (act.to) platform.open(act.to);
			};
			if (!isThenable(result)) {
				finish();
				return result;
			}
			return Promise.resolve(result).then((value) => {
				finish();
				return value;
			});
		};
		const go = (act: Attemptable) => {
			if (act.sheet) {
				openSheet(act.sheet);
				return;
			}
			const result = work(act);
			if (where === "line" || !isThenable(result)) return result;
			return Promise.resolve(result).catch((error: unknown) => {
				drew(error);
				if (isPlaced(error)) return;
				platform.toast(failedSentence(port, words, error), { tone: "failed" });
			});
		};
		return {
			pending,
			holds: pending !== undefined,
			line:
				failure && !isPlaced(failure.error)
					? failedSentence(port, words, failure.error)
					: undefined,
			attempt: (key, act) => {
				if (occupied.current) return;
				occupied.current = true;
				attempt.attempt(key, () =>
					afterRun(
						() => {
							if (!act.confirm) return go(act);
							return ask({
								...act.confirm,
								act: {
									label: act.label ?? words.done,
									destructive: act.destructive,
								},
							}).then((taken) => (taken ? go(act) : undefined));
						},
						() => {
							occupied.current = false;
						},
					),
				);
			},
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
