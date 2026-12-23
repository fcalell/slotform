import type { Act, IconAct, Keyed } from "./descriptors.ts";
import {
	type Datum,
	type Drawn,
	endedReason,
	type Fielded,
	lift,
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

export function keepSave(
	save: PromiseLike<unknown>,
	reconciled: () => Promise<void>,
	to: { release: () => void; rollback: (error: unknown) => void },
): void {
	save.then(() => reconciled().then(to.release), to.rollback);
}

/** The acts of a collection by their keys. An act with no key, or two under one, throws: pending work, a confirmation and a failure belong to a key. */
export function identified<A extends { label?: string }>(
	where: string,
	acts: readonly A[],
): ReadonlyMap<string, A> {
	const byKey = new Map<string, A>();
	for (const act of acts) {
		const { key } = act as { key?: unknown };
		if (typeof key !== "string" || key === "")
			throw new Error(`${where}: "${act.label}" has no \`key\`.`);
		if (byKey.has(key))
			throw new Error(`${where}: two acts share the key "${key}".`);
		byKey.set(key, act);
	}
	return byKey;
}

/** Nothing was sent: the act was blocked, removed or changed terms between its press and its turn. */
export class Withdrawn extends Error {
	constructor() {
		super("The act changed before it ran.");
		this.name = "Withdrawn";
	}
}

/** The caller that acted is gone, so what became of its act is told to no one: nothing was sent, or its answer was dropped. */
export class CallerGone extends Error {
	constructor() {
		super("The caller changed.");
		this.name = "CallerGone";
	}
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
): { painted: boolean; items: readonly (E | Keyed<Act>)[] } {
	if (!offer.painted) return { painted: false, items: offer.value ?? [] };
	const ended = endedReason(words, offer.phase);
	if (ended === undefined) return { painted: true, items: [] };
	return { painted: false, items: endedItems(words, ended) };
}

const NEVER_PRESSED = (): void => undefined;

function endedItems(words: Words, reason: string): readonly Keyed<Act>[] {
	return [
		{ key: "ended", label: words.more, blocked: reason, onAct: NEVER_PRESSED },
	];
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
