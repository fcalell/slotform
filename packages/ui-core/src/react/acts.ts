import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import {
	CallerGone,
	drew,
	isPlaced,
	isThenable,
	keepSave,
	type Offered,
	offered,
	offerOf,
	Withdrawn,
} from "../acts.ts";
import type { Act, ActText, Sent } from "../descriptors.ts";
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
import type { Tone } from "../tokens.ts";
import { failedSentence } from "./failed.ts";
import { type SendHow, type Submitting, usePort } from "./port.ts";
import { useDrawsFailure, useSelections } from "./read.ts";
import { useWords } from "./words.ts";

/** The send of a mutation, `useMutation(api.x.create.mutation())`: its promise resolves with the result, or rejects with the outcome, once the reads its declared writes meet stand refreshed. Every call is a submission of its own, however equal its input, and nothing sends one again. `sent` is the latest send as a read a view draws or `useQuery` observes: idle before it, waiting while it is in flight, failed with its refusal, answered with its result. `how.key` follows the sends made under one key (a record, an attempt), and `how.urgent` sends ahead of the writes still waiting, for a mutation that stops or cancels one. */
export function useMutation<M extends Mutation>(
	mutation: M,
	how?: SendHow,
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

type Draft<T> = (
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

function useDraft<T>(
	value: Datum<T>,
	failed: (error: unknown, again: (() => void) | undefined) => void,
	held: Submitting["held"],
	landed: () => void,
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
		const saving = save && port.act(save, { held });
		if (!isThenable(saving)) {
			setIntents(NO_INTENTS);
			if (key !== undefined) setKept({ key, value: next });
			return undefined;
		}
		setKept(null);
		setIntents((all) => [...all, { seq, key, value: next }]);
		const reads = readsOf(value);
		keepSave(saving, () => port.reconciled(reads, since), {
			release: () => {
				setIntents((all) => all.filter((intent) => intent.seq > seq));
				if (seq === latest.current) landed();
			},
			rollback: (error) => {
				setIntents((all) => all.filter((intent) => intent.seq !== seq));
				drew(error);
				if (
					seq === latest.current &&
					!(error instanceof CallerGone) &&
					!isPlaced(error)
				)
					failed(
						error,
						port.repeats(error)
							? () => {
									if (seq === latest.current) void change(next, save);
								}
							: undefined,
					);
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

function blocked<T>(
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

interface ToastOptions {
	tone?: Tone;
	act?: Act;
	onGone?: () => void;
	id?: string;
	subject?: string;
	/** It stays until it is dismissed. */
	stays?: boolean;
}

interface ActPlatform {
	toast(sentence: string, options?: ToastOptions): void;
	dismiss(id: string): void;
	open(href: string): unknown;
}

type Attemptable = Partial<
	Pick<
		ActText,
		"done" | "to" | "label" | "destructive" | "blocked" | "subject" | "urgent"
	>
> & {
	onAct?: () => unknown;
	send?: Sent;
};

/** An act as its host registers it: as it stands now, or as a function of what its press is given (the rows dropped), for an act that has none before. */
export type Registered = Attemptable | ((given: unknown) => Attemptable);

/** The one owner of a host's acts: each is registered under its key and pressed by it, so a press, its turn among the writes and its Retry all read the act as it stands. */
export interface Acting<K> {
	pending: K | undefined;
	holds: boolean;
	/** That the attempt is held behind a write whose outcome is not known; else the latest attempt's failure, in words its outcome proves. */
	line: string | undefined;
	/** What the line offers: Retry runs the failed act again (a `send` as the same submission), only where its outcome proves nothing applied and the act stands unchanged or its host has left; Check asks what became of one whose outcome is unknown, and sends nothing; Discard drops one that is held. */
	recover: Recovery | undefined;
	/** Runs the act registered under the key; what it returns settles once a held attempt has. A key with no act, or a blocked one, runs nothing. */
	press(key: K, given?: unknown): Promise<void> | undefined;
	register(host: string, acts: ReadonlyMap<K, Registered>): void;
	unregister(host: string): void;
}

interface Recovery {
	label: string;
	run: () => Promise<void> | undefined;
}

const noop = (): undefined => undefined;

interface Attempted<K> {
	key: K;
	given: unknown;
	act: Attemptable;
	terms: string;
	caller: string;
	submission: string;
}

interface Failure<K> extends Attempted<K> {
	error: unknown;
}

/** Registers a host's acts, by their stable keys, with their owner after every render. */
export function useActs<K>(
	acting: Acting<K>,
	acts: ReadonlyMap<K, Registered>,
): void {
	const host = useId();
	const { register, unregister } = acting;
	useLayoutEffect(() => register(host, acts));
	useLayoutEffect(() => () => unregister(host), [unregister, host]);
}

/** The act hooks over a platform's toast and route opening: `useAct`, the owner of a host's acts, and `useHeldDraft`, a bare control's draft. */
export function createActs(platform: ActPlatform): {
	useAct: <K = true>(where: "line" | "toast") => Acting<K>;
	useHeldDraft: <T>(value: Datum<T>) => Draft<T>;
} {
	function useAct<K = true>(where: "line" | "toast"): Acting<K> {
		const port = usePort();
		const words = useWords();
		const epoch = port.useCaller(null).generation;
		const [state, setState] = useState<{
			epoch: string;
			pending?: K;
			failure?: Failure<K>;
			discard?: () => void;
		}>({ epoch });
		const own = useId();
		const [hosts] = useState(
			() => new Map<string, ReadonlyMap<K, Registered>>(),
		);
		const live = useRef(epoch);
		const latest = useRef(0);
		const waiting = useRef<{ one: Attempted<K>; discard: () => void }>(
			undefined,
		);
		const occupied = useRef<string>(undefined);

		const find = (key: K, given: unknown): Attemptable | undefined => {
			for (const acts of hosts.values()) {
				const act = acts.get(key);
				if (act) return typeof act === "function" ? act(given) : act;
			}
			return undefined;
		};
		const termsOf = (act: Attemptable) =>
			stable([
				act.label,
				act.destructive === true,
				act.subject,
				act.to,
				act.send && port.review(act.send.mutation, act.send.input),
			]);
		const stands = (one: Attempted<K>) => {
			const act = find(one.key, one.given);
			return (
				one.caller === live.current &&
				act !== undefined &&
				act.blocked === undefined &&
				termsOf(act) === one.terms
			);
		};
		const ended = (one: Attempted<K>) =>
			one.caller !== live.current || one.caller !== port.generation(null);

		useLayoutEffect(() => {
			live.current = epoch;
		});
		const register = useCallback(
			(host: string, acts: ReadonlyMap<K, Registered>) => {
				for (const [other, held] of hosts)
					if (other !== host)
						for (const key of acts.keys())
							if (held.has(key))
								throw new Error(
									`Two acts of one owner share the key "${String(key)}".`,
								);
				hosts.set(host, acts);
			},
			[hosts],
		);
		const unregister = useCallback(
			(host: string) => {
				hosts.delete(host);
			},
			[hosts],
		);

		const sentence = ({ act, error }: Failure<K>) => {
			if (error instanceof Withdrawn) return words.actChanged;
			return failedSentence(port, words, error, act.send !== undefined);
		};
		const sayHeld = (one: Attempted<K>, discard: (() => void) | undefined) => {
			if (!discard) return platform.dismiss(toastOf(one.key));
			platform.toast(words.actHeld, {
				act: { label: words.discard, onAct: discard },
				id: toastOf(one.key),
				subject: one.act.label,
				stays: true,
			});
		};
		const heldBack = (one: Attempted<K>, discard: (() => void) | undefined) => {
			if (occupied.current !== one.caller) return;
			waiting.current = discard && { one, discard };
			if (where === "toast") sayHeld(one, discard);
			setState((now) => ({ ...now, discard }));
		};
		const work = (one: Attempted<K>): unknown => {
			const { act, submission } = one;
			const held = (discard: (() => void) | undefined) =>
				heldBack(one, discard);
			const result = act.send
				? port.send(act.send.mutation, act.send.input, {
						submission,
						urgent: act.urgent,
						held,
						stands: () => hosts.size === 0 || stands(one),
					})
				: port.act(act.onAct ?? noop, { held });
			const settled = () => {
				if (ended(one)) return;
				if (act.done) platform.toast(act.done);
				if (act.to) platform.open(act.to);
			};
			return isThenable(result)
				? Promise.resolve(result).then(settled)
				: settled();
		};

		const recoveryOf = (failure: Failure<K>): Recovery | undefined => {
			const check = port.check(failure.error);
			if (check)
				return {
					label: words.check,
					run: () => hold(failure, check),
				};
			const again = failure.act.send ? port.retries : port.repeats;
			return again(failure.error)
				? {
						label: words.retry,
						run: () => {
							if (hosts.size === 0 || stands(failure))
								return hold(failure, () => work(failure));
							setState({ epoch });
							return undefined;
						},
					}
				: undefined;
		};
		const failed = (failure: Failure<K>): Failure<K> | undefined => {
			const { error } = failure;
			drew(error);
			if (isPlaced(error) || error instanceof CallerGone) return undefined;
			if (where === "line") return failure;
			const recover = recoveryOf(failure);
			platform.toast(sentence(failure), {
				tone: "failed",
				act: recover && { label: recover.label, onAct: recover.run },
				id: toastOf(failure.key),
				subject: failure.act.label,
			});
			return undefined;
		};
		const toastOf = (key: K) => `${own}:${stable(key)}`;

		const hold = (
			one: Attempted<K>,
			run: () => unknown,
		): Promise<void> | undefined => {
			if (occupied.current === one.caller) return undefined;
			occupied.current = one.caller;
			const seq = ++latest.current;
			const settle = (failure?: Failure<K>) => {
				if (seq !== latest.current) return;
				occupied.current = undefined;
				waiting.current = undefined;
				setState({ epoch: one.caller, failure });
			};
			const reject = (error: unknown) =>
				settle(ended(one) ? undefined : failed({ ...one, error }));
			const succeed = () => {
				if (where === "toast" && !ended(one))
					platform.dismiss(toastOf(one.key));
				settle();
			};
			let result: unknown;
			try {
				result = run();
			} catch (error) {
				reject(error);
				return undefined;
			}
			if (!isThenable(result)) {
				succeed();
				return undefined;
			}
			setState({ epoch: one.caller, pending: one.key });
			return Promise.resolve(result).then(succeed, reject);
		};
		const current = state.epoch === epoch ? state : { epoch };
		const { pending, failure, discard } = current;
		const press = (key: K, given?: unknown): Promise<void> | undefined => {
			const found = find(key, given);
			if (found === undefined || found.blocked !== undefined) return undefined;
			const back = waiting.current;
			if (back?.one.key === key && occupied.current === epoch) {
				if (where === "toast") sayHeld(back.one, back.discard);
				return undefined;
			}
			if (failure?.key === key) {
				const check = port.check(failure.error);
				if (check) return hold(failure, check);
			}
			const one = {
				key,
				given,
				act: found.send ? { ...found, send: { ...found.send } } : found,
				terms: "",
				caller: epoch,
				submission: crypto.randomUUID(),
			};
			let terms: string;
			try {
				terms = termsOf(found);
			} catch (error) {
				return hold(one, () => Promise.reject(error));
			}
			const fixed = { ...one, terms };
			return hold(fixed, () => work(fixed));
		};
		return {
			pending,
			holds: pending !== undefined,
			line: discard ? words.actHeld : failure && sentence(failure),
			recover: discard
				? {
						label: words.discard,
						run: () => {
							discard();
							return undefined;
						},
					}
				: failure && recoveryOf(failure),
			press,
			register,
			unregister,
		};
	}

	function useHeldDraft<T>(value: Datum<T>): Draft<T> {
		const port = usePort();
		const words = useWords();
		const own = useId();
		const draft = useDraft(
			value,
			(error, again) =>
				platform.toast(failedSentence(port, words, error), {
					tone: "failed",
					id: own,
					act: again && { label: words.retry, onAct: again },
				}),
			(discard) => {
				if (discard)
					platform.toast(words.actHeld, {
						id: own,
						act: { label: words.discard, onAct: discard },
						stays: true,
					});
				else platform.dismiss(own);
			},
			() => platform.dismiss(own),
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

/** A host's act as a region takes it (a constant, a selection of it, or a constant whose `label` or `blocked` is a selection), as it draws: `offerOf` over its read, whose failure the host draws. */
export function useOffer<A extends { blocked?: string }>(
	act: Offered<A | undefined>,
) {
	const whole = [offered<A | undefined>(act)] as const;
	useDrawsFailure(whole);
	const [offer] = useSelections(whole);
	return offerOf<A>(useWords(), offer as Drawn<A | undefined>);
}
