import type { Act, IconAct } from "./descriptors.ts";
import {
	type Datum,
	type Drawn,
	endedReason,
	type Fielded,
	lift,
	type Read,
} from "./read.ts";
import { ACT_TEXT, type ActText } from "./reason.ts";
import type { Words } from "./tokens.ts";

export interface Issue {
	path: readonly (string | number)[];
	message: string;
}

export function isThenable(v: unknown): v is PromiseLike<unknown> {
	return (
		(typeof v === "object" || typeof v === "function") &&
		v !== null &&
		typeof (v as { then?: unknown }).then === "function"
	);
}

/** Runs `run` and settles once it ends: `settle(true)` where it threw or its promise rejected, `settle(false)` where it returned or resolved. Its result, or a promise of it, is returned, and a failure is thrown on. */
export function afterRun(
	run: () => unknown,
	settle: (failed: boolean) => void,
): unknown {
	let ran: unknown;
	try {
		ran = run();
	} catch (error) {
		settle(true);
		throw error;
	}
	if (!isThenable(ran)) {
		settle(false);
		return ran;
	}
	return Promise.resolve(ran).then(
		(done) => {
			settle(false);
			return done;
		},
		(error: unknown) => {
			settle(true);
			throw error;
		},
	);
}

const drawn = new WeakSet<object>();

export function drew(error: unknown): void {
	if (typeof error === "object" && error !== null) drawn.add(error);
}

export function wasDrawn(error: unknown): boolean {
	return typeof error === "object" && error !== null && drawn.has(error);
}

const placedErrors = new WeakSet<object>();

/** Marks a rejection whose sentences its own host already draws in place: the act's holder draws no line or toast for it, the act ready again. */
export function placed(error: unknown): void {
	if (typeof error === "object" && error !== null) placedErrors.add(error);
}

export function isPlaced(error: unknown): boolean {
	return typeof error === "object" && error !== null && placedErrors.has(error);
}

/** An act, a link or a list of them as a region takes it: a constant, a selection of the whole, or a constant whose `label` or `blocked` is a selection (a reason from a read, a label that counts). */
export type Offered<T> = Fielded<T, ActText>;

/** An `Offered` made whole (a selection of the act with each text prop's value in its place), which the host draws as any act given as a datum. */
export function offered<T>(given: Offered<T>): Datum<T>;
export function offered<T>(given: Offered<T> | undefined): Datum<T> | undefined;
export function offered<T>(
	given: Offered<T> | undefined,
): Datum<T> | undefined {
	return lift<T, ActText>(given, ACT_TEXT);
}

export interface AttemptState<K> {
	pending?: K;
	failure?: { key: K; error: unknown };
}

export function startAttempt<K>(
	key: K,
	onAct: () => unknown,
	latest: () => boolean,
	set: (state: AttemptState<K>) => void,
): void {
	let result: unknown;
	try {
		result = onAct();
	} catch (error) {
		set({});
		throw error;
	}
	if (!isThenable(result)) {
		set({});
		return;
	}
	set({ pending: key });
	result.then(
		() => {
			if (latest()) set({});
		},
		(error) => {
			drew(error);
			if (latest()) set({ failure: { key, error } });
		},
	);
}

export function keepSave(
	save: PromiseLike<unknown>,
	reads: readonly Read<unknown>[],
	settled: (reads: readonly Read<unknown>[]) => Promise<void>,
	to: {
		latest: () => boolean;
		release: () => void;
		rollback: (error: unknown) => void;
	},
): void {
	save.then(
		() =>
			settled(reads).then(() => {
				if (to.latest()) to.release();
			}),
		(error) => {
			if (to.latest()) to.rollback(error);
			else drew(error);
		},
	);
}

export class Unreached extends Error {
	constructor() {
		super("The server is out of reach.");
		this.name = "Unreached";
	}
}

/** What a more menu holds and whether it paints: its own items, or the one blocked item once their read ended. */
export function moreMenu<E>(
	words: Words,
	offer: Drawn<readonly E[] | undefined>,
): { painted: boolean; items: readonly (E | Act)[] } {
	if (!offer.painted) return { painted: false, items: offer.value ?? [] };
	const ended = endedReason(words, offer.phase);
	if (ended === undefined) return { painted: true, items: [] };
	return { painted: false, items: endedItems(words, ended) };
}

const NEVER_PRESSED = (): void => undefined;

function endedItems(words: Words, reason: string): readonly Act[] {
	return [{ label: words.more, blocked: reason, onAct: NEVER_PRESSED }];
}

/** An icon act given as its own datum as its host draws it: waiting while the read lands, the act once it did, and once the read ended the alert glyph named and blocked by the sentence, never a false yes; `drawn` while it waits or is given, so its host keeps its place. */
export function offerOf<A extends { blocked?: string }>(
	words: Words,
	offer: Drawn<A | undefined>,
): {
	waits: boolean;
	drawn: boolean;
	given: A | IconAct | undefined;
	blocked: string | undefined;
} {
	if (!offer.painted)
		return {
			waits: false,
			drawn: offer.value !== undefined,
			given: offer.value,
			blocked: offer.value?.blocked,
		};
	const ended = endedReason(words, offer.phase);
	if (ended === undefined)
		return { waits: true, drawn: true, given: undefined, blocked: undefined };
	const given: IconAct = {
		label: ended,
		icon: "CircleAlert",
		blocked: ended,
		onAct: NEVER_PRESSED,
	};
	return { waits: false, drawn: true, given, blocked: ended };
}
