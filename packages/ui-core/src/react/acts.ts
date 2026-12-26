import {
	createContext,
	use,
	useCallback,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	CallerGone,
	drew,
	isPlaced,
	isThenable,
	keepSave,
	moreMenu,
	type Offered,
	offered,
	offerOf,
	Withdrawn,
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
import { failedSentence } from "./failed.ts";
import { type SendHow, type Submitting, usePort } from "./port.ts";
import { useDrawsFailure, useSelections } from "./read.ts";
import { usePressed } from "./reason.ts";
import { OpenedSheet } from "./sheets.ts";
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
	failed: (error: unknown, again: (() => void) | undefined) => void,
	owned = false,
	held?: Submitting["held"],
	landed?: () => void,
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
		if (owned) {
			const saving = save?.();
			return isThenable(saving)
				? Promise.resolve(saving).then(() => undefined)
				: undefined;
		}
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
				if (seq === latest.current) landed?.();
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

/** The draft a field hosts for its control's save (the value alone where a form `owned` it: the form holds its edits and draws its refusals), and the line the save's rejection draws in: the latest save's alone, cleared by the next change. */
export function useFieldDraft<T>(
	value: Datum<T>,
	owned = false,
): {
	draft: Draft<T>;
	refused: string | undefined;
} {
	const port = usePort();
	const words = useWords();
	const [refused, refuse] = useState<string>();
	const [waits, wait] = useState(false);
	const draft = useDraft(
		value,
		(error) => refuse(failedSentence(port, words, error)),
		owned,
		(discard) => wait(discard !== undefined),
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
		refused: refused ?? (waits ? words.actHeld : pressed ? reason : undefined),
	};
}

/** What a platform's toast offers: how the act it reports ended, the act it reports on (`subject`), an act (a route or a retry), a call once it has left, and an `id` under which a later toast replaces it in place. */
export interface ToastOptions {
	tone?: Tone;
	act?: Act;
	onGone?: () => void;
	id?: string;
	subject?: string;
	/** It stays until it is dismissed. */
	stays?: boolean;
}

/** The calls the act sequence makes of its platform: a toast, its dismissal by id, and the opening of an act's `to`. */
export interface ActPlatform {
	toast(sentence: string, options?: ToastOptions): void;
	dismiss(id: string): void;
	open(href: string): unknown;
}

/** What an owner runs: the command (`onAct` or `send`), its wiring (`confirm`, `done`, `to`, `close`, and the `sheet` it opens through `openSheet`), and the words a `confirm`'s decision draws its act with. */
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
		| "urgent"
	>
> & {
	onAct?: () => unknown;
	send?: Sent;
	/** The sheet the press opens in place of running, or with a `send`, the sheet over that send. */
	sheet?: unknown;
	/** Reads what the act resolved with: a sentence when it applied only in part, drawn as the act's line with no Retry, in place of its `done`, `to` and `close`. */
	report?: (value: unknown) => string | undefined;
	/** Asked at the press, before any confirmation: what it throws is the attempt's failure, and nothing is asked or sent. */
	check?: () => void;
	/** Runs the command its own way, once confirmed: what it answers is the command's result. */
	within?: (command: (how?: Prepared) => unknown) => unknown;
	/** What the press froze is what is sent: the viewer may go on editing while the write waits its turn. */
	frozen?: true;
};

/** What a form adds to its own send. */
export type Prepared = Pick<Submitting, "prepare" | "acknowledged">;

/** An act as its host registers it: as it stands now, or as a function of what its press is given (the rows dropped), for an act that has none before. */
export type Registered = Attemptable | ((given: unknown) => Attemptable);

/** The one owner of a host's acts: each is registered under its key and pressed by it, so a press, its confirmation, its turn among the writes and its Retry all read the act as it stands. */
export interface Acting<K> {
	pending: K | undefined;
	holds: boolean;
	/** That the attempt is held behind a write whose outcome is not known; else the latest attempt's failure, in words its outcome proves, why its confirmation could not be shown, or what its `report` said it left undone. */
	line: string | undefined;
	/** What the line offers: Retry runs the failed act again (a `send` as the same submission), only where its outcome proves nothing applied and the act stands unchanged or its host has left; Check asks what became of one whose outcome is unknown, and sends nothing; Discard drops one that is held. */
	recover: Recovery | undefined;
	/** Runs the act registered under the key; what it returns settles once a held attempt has. A key with no act, or a blocked one, runs nothing. */
	press(key: K, given?: unknown): Promise<void> | undefined;
	register(host: string, acts: ReadonlyMap<K, Registered>): void;
	unregister(host: string): void;
}

/** What a failed act's line or toast offers after its sentence. */
export interface Recovery {
	label: string;
	run: () => Promise<void> | undefined;
}

class Unshown extends Error {}

class Partly {
	sentence: string;
	constructor(sentence: string) {
		this.sentence = sentence;
	}
}

const noop = (): undefined => undefined;

interface Attempted<K> {
	key: K;
	given: unknown;
	act: Attemptable;
	terms: string;
	bounds: string;
	caller: string;
	task: string;
	submission: string;
}

interface Failure<K> extends Attempted<K> {
	error: unknown;
}

/** The task the acts below stand in, by its open key: what an act of a task that ended resolves with is told to no one. */
export const ActTask = createContext("");

/** Registers a host's acts, by their stable keys, with their owner after every render: a confirmation open for a key is withdrawn once its act is gone, blocked or changed. */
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
	useAct: <K = true>(where: "line" | "toast", task?: string) => Acting<K>;
	useHeldDraft: <T>(value: Datum<T>) => Draft<T>;
} {
	function useAct<K = true>(where: "line" | "toast", task?: string): Acting<K> {
		const port = usePort();
		const words = useWords();
		const sheet = use(OpenedSheet);
		const around = use(ActTask);
		const caller = port.useCaller(null).generation;
		const epoch = stable([caller, task ?? around]);
		const [state, setState] = useState<{
			epoch: string;
			pending?: K;
			failure?: Failure<K>;
			partly?: string;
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
		const asking = useRef<
			(Attempted<K> & { withdraw: () => void }) | undefined
		>(undefined);

		const find = (key: K, given: unknown): Attemptable | undefined => {
			for (const acts of hosts.values()) {
				const act = acts.get(key);
				if (act) return typeof act === "function" ? act(given) : act;
			}
			return undefined;
		};
		const termsOf = (act: Attemptable, of: string) => {
			const review = act.send && port.review(act.send.mutation, act.send.input);
			const bounds = [
				of,
				act.label,
				act.destructive === true,
				act.confirm,
				act.subject,
				act.to,
				review && { ...review, input: null },
			];
			return {
				bounds: stable(bounds),
				terms: stable([bounds, review?.input]),
			};
		};
		const stands = (one: Attempted<K>, taken = false) => {
			const act = find(one.key, one.given);
			if (
				one.task !== live.current ||
				act === undefined ||
				act.blocked !== undefined
			)
				return false;
			const now = termsOf(act, one.task);
			return taken && act.frozen
				? now.bounds === one.bounds
				: now.terms === one.terms;
		};
		const frozen = (act: Attemptable): Attemptable =>
			act.send ? { ...act, send: { ...act.send } } : act;
		const ended = (one: Attempted<K>) =>
			one.task !== live.current || one.caller !== port.generation(null);

		useLayoutEffect(() => {
			if (live.current === epoch) return;
			live.current = epoch;
			asking.current?.withdraw();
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
				checkAsked.current();
			},
			[hosts],
		);
		const unregister = useCallback(
			(host: string) => {
				hosts.delete(host);
				queueMicrotask(() => checkAsked.current());
			},
			[hosts],
		);
		const checkAsked = useRef(noop as () => void);
		checkAsked.current = () => {
			const open = asking.current;
			if (open && !stands(open)) open.withdraw();
		};

		const sentence = ({ act, error }: Failure<K>) => {
			if (error instanceof Unshown) return words.confirmUnshown;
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
			if (occupied.current !== one.task) return;
			waiting.current = discard && { one, discard };
			if (where === "toast") sayHeld(one, discard);
			setState((now) => ({ ...now, discard }));
		};
		const command =
			(one: Attempted<K>) =>
			(how?: Prepared): unknown => {
				const { act, submission } = one;
				const held = (discard: (() => void) | undefined) =>
					heldBack(one, discard);
				if (!act.send)
					return port.act(act.onAct ?? noop, {
						confirmed: act.confirm !== undefined,
						held,
					});
				return port.send(act.send.mutation, act.send.input, {
					submission,
					urgent: act.urgent,
					held,
					...how,
					stands: () => hosts.size === 0 || stands(one, true),
				});
			};
		const work = (one: Attempted<K>): unknown => {
			const { act } = one;
			if (act.sheet !== undefined) {
				openSheet(
					typeof act.sheet === "function" && act.send
						? act.sheet(
								port.start(act.send.mutation, act.send.input, {
									submission: one.submission,
									urgent: act.urgent,
									held: (discard) => sayHeld(one, discard),
								}),
							)
						: act.sheet,
				);
				return undefined;
			}
			const run = command(one);
			const result = act.within ? act.within(run) : run();
			const settled = (value: unknown) => {
				if (ended(one)) return undefined;
				const partly = act.report?.(value);
				if (partly !== undefined) return new Partly(partly);
				if (act.done) platform.toast(act.done);
				if (act.close && sheet) closeSheet(sheet.id);
				if (act.to) platform.open(act.to);
				return value;
			};
			return isThenable(result)
				? Promise.resolve(result).then(settled)
				: settled(result);
		};
		const confirmed = async (one: Attempted<K>, decision: Decision) => {
			const asked = ask({
				...decision,
				act: {
					label: one.act.label ?? words.done,
					destructive: one.act.destructive,
				},
			});
			asking.current = { ...one, withdraw: asked.withdraw };
			const answer = await asked.answer;
			asking.current = undefined;
			if (answer === "unshown") throw new Unshown();
			if (answer === "declined") return undefined;
			if (answer === "withdrawn" || !stands(one)) throw new Withdrawn();
			return work({
				...one,
				act: frozen(find(one.key, one.given) ?? one.act),
			});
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
							const left = hosts.size === 0 && !failure.act.confirm;
							if (left || stands(failure)) return attempt(failure);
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
			if (occupied.current === one.task) return undefined;
			occupied.current = one.task;
			const seq = ++latest.current;
			const settle = (next: { failure?: Failure<K>; partly?: string }) => {
				if (seq !== latest.current) return;
				occupied.current = undefined;
				waiting.current = undefined;
				setState({ epoch: one.task, ...next });
			};
			const reject = (error: unknown) =>
				settle(ended(one) ? {} : { failure: failed({ ...one, error }) });
			const succeed = (value: unknown) => {
				const partly = value instanceof Partly ? value.sentence : undefined;
				if (where === "toast" && !ended(one)) {
					if (partly === undefined) platform.dismiss(toastOf(one.key));
					else
						platform.toast(partly, {
							tone: "failed",
							id: toastOf(one.key),
							subject: one.act.label,
						});
				}
				settle(where === "line" && partly !== undefined ? { partly } : {});
			};
			let result: unknown;
			try {
				result = run();
			} catch (error) {
				reject(error);
				return undefined;
			}
			if (!isThenable(result)) {
				succeed(result);
				return undefined;
			}
			setState({ epoch: one.task, pending: one.key });
			return Promise.resolve(result).then(succeed, reject);
		};
		const attempt = (one: Attempted<K>) =>
			hold(one, () => {
				one.act.check?.();
				return one.act.confirm ? confirmed(one, one.act.confirm) : work(one);
			});
		const current = state.epoch === epoch ? state : { epoch };
		const { pending, failure, partly, discard } = current;
		const press = (key: K, given?: unknown): Promise<void> | undefined => {
			const found = find(key, given);
			if (found === undefined || found.blocked !== undefined) return undefined;
			const back = waiting.current;
			if (back?.one.key === key && occupied.current === epoch) {
				if (where === "toast") sayHeld(back.one, back.discard);
				return undefined;
			}
			const act = frozen(found);
			if (failure?.key === key) {
				const check = port.check(failure.error);
				if (check) return hold(failure, check);
			}
			const submission = crypto.randomUUID();
			const one = {
				key,
				given,
				act,
				terms: "",
				bounds: "",
				caller,
				task: epoch,
				submission,
			};
			let terms: { terms: string; bounds: string };
			try {
				terms = termsOf(act, epoch);
			} catch (error) {
				return hold(one, () => Promise.reject(error));
			}
			return attempt({ ...one, ...terms });
		};
		return {
			pending,
			holds: pending !== undefined,
			line: discard ? words.actHeld : failure ? sentence(failure) : partly,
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
			false,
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
