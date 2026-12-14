import { use, useRef, useState } from "react";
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
import type { Act } from "../descriptors.ts";
import {
	type Datum,
	type Drawn,
	endedReason,
	isEnded,
	readKey,
	readsOf,
} from "../read.ts";
import { pressStands } from "../reason.ts";
import { closeSheet, openSheet } from "../sheets.ts";
import type { Tone, Words } from "../tokens.ts";
import { ask } from "./confirm.ts";
import { failedSentence } from "./failed.ts";
import { type ReadPort, usePort } from "./port.ts";
import { useDrawsFailure, useSelections } from "./read.ts";
import { usePressed } from "./reason.ts";
import { OpenedSheet } from "./sheets.ts";
import { useWords } from "./words.ts";

export interface Draft<T> {
	/** The value is not here (its read waits, stands still or ended): `value` is the stand-in. */
	painted: boolean;
	/** The read the value is a selection over ended: the control stands with no value and blocked, a change saying so instead of changing. */
	ended: boolean;
	/** How that read ended, while `ended`. */
	endedBy: "failed" | "missing" | undefined;
	value: T;
	change: (next: T, save?: () => unknown) => Promise<void> | undefined;
}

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

export function useDraft<T>(
	value: Datum<T>,
	failed: (error: unknown, again: () => unknown) => void,
): Draft<T> {
	const port = usePort();
	const [drawn] = useSelections([value] as const);
	const key = readKey(value);
	const [kept, setKept] = useState<Kept<T> | null>(null);
	const [held, setHeld] = useState<Kept<T> | null>(null);
	const latest = useRef(0);
	const liveKept = draftFor(kept, key);
	const liveHeld = draftFor(held, key);
	if (kept && !liveKept) setKept(null);
	if (held && !liveHeld) setHeld(null);
	const live = liveHeld ?? liveKept;
	const change = (next: T, save?: () => unknown): Promise<void> | undefined => {
		const seq = ++latest.current;
		const saving = save && port.act(save);
		if (!isThenable(saving)) {
			setHeld(null);
			if (key !== undefined) setKept({ key, value: next });
			return undefined;
		}
		setKept(null);
		setHeld({ key, value: next });
		keepSave(saving, readsOf(value), port.settled, {
			latest: () => seq === latest.current,
			release: () => setHeld(null),
			rollback: (error) => {
				setHeld(null);
				drew(error);
				failed(error, () => change(next, save));
			},
		});
		return Promise.resolve(saving).then(
			() => undefined,
			() => undefined,
		);
	};
	const endedBy =
		!live && drawn.painted && isEnded(drawn.phase) ? drawn.phase : undefined;
	return {
		painted: !live && drawn.painted,
		ended: endedBy !== undefined,
		endedBy,
		value: live ? live.value : (drawn.value as T),
		change,
	};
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
	function failedToast(
		port: ReadPort,
		words: Words,
		error: unknown,
		again: () => unknown,
	) {
		platform.toast(failedSentence(port, words, error), {
			tone: "failed",
			act: port.retries(error)
				? { label: words.retry, onAct: again }
				: undefined,
		});
	}

	function useAct<K = true>(where: "line" | "toast"): Acting<K> {
		const port = usePort();
		const words = useWords();
		const attempt = useAttempt<K>();
		const sheet = use(OpenedSheet);
		const { pending, failure } = attempt;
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
		const go = (key: K, act: Attemptable) => {
			if (act.sheet) {
				openSheet(act.sheet);
				return;
			}
			attempt.attempt(key, () => {
				const result = work(act);
				if (where === "line" || !isThenable(result)) return result;
				return Promise.resolve(result).catch((error: unknown) => {
					drew(error);
					if (isPlaced(error)) return;
					failedToast(port, words, error, () => work(act));
				});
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
				if (!act.confirm) return go(key, act);
				ask({
					...act.confirm,
					act: {
						label: act.label ?? words.done,
						destructive: act.destructive,
					},
				}).then((taken) => {
					if (taken) go(key, act);
				});
			},
		};
	}

	function useHeldDraft<T>(value: Datum<T>): Draft<T> {
		const port = usePort();
		const words = useWords();
		const draft = useDraft(value, (error, again) =>
			failedToast(port, words, error, again),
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
