import { record } from "./record.ts";
import { createTicker, groupZeros } from "./scramble.ts";
import { createStore } from "./store.ts";
import {
	LOADING_REGIONS,
	type LoadingPaint,
	type LoadingRegion,
	MOTION_KNOBS,
	type MotionKnobName,
} from "./tokens.ts";

const DEFAULTS = Object.fromEntries(
	MOTION_KNOBS.map((knob) => [knob.name, knob.default]),
) as Record<MotionKnobName, number>;

export const tuned: Record<MotionKnobName, number> = { ...DEFAULTS };

const motion = createStore(tuned);

export function tune(name: MotionKnobName, value: number): void {
	tuned[name] = value;
	motion.emit();
}

export const subscribeMotion = motion.subscribe;

export const loading: Record<LoadingRegion, LoadingPaint> = record(
	LOADING_REGIONS,
	(): LoadingPaint => "pulse",
);

export function setLoading(next: Partial<Record<LoadingRegion, LoadingPaint>>) {
	Object.assign(loading, next);
	motion.emit();
}

export function kindOf(role: PaintRole): LoadingRegion {
	if (role === "figure" || role === "id") return role;
	return "text";
}

const WRAPS: ReadonlySet<PaintRole> = new Set(["sentence", "paragraph"]);

export function scrambled(role: PaintRole): boolean {
	return loading[kindOf(role)] === "scramble" && !WRAPS.has(role);
}

export const ticker = createTicker(() => tuned.tick);

export function paintWait(elapsed: number): number {
	if (elapsed < tuned.waitDelay) return 0;
	return Math.max(0, tuned.waitDelay + tuned.waitMin - elapsed);
}

export const PAINT_ROWS = 4;

export const PAINT_TURNS = ["you", "other"] as const;

export type PaintRole =
	| "title"
	| "name"
	| "word"
	| "phrase"
	| "sentence"
	| "paragraph"
	| "figure"
	| "id";

const LENGTHS: Record<PaintRole, readonly number[]> = {
	title: [22, 28, 16],
	name: [12, 9, 15],
	word: [6, 8, 5],
	phrase: [16, 12, 20],
	sentence: [64, 52, 72],
	paragraph: [180, 140],
	figure: [3, 4, 2],
	id: [10, 8, 12],
};

const DIGITS: ReadonlySet<PaintRole> = new Set(["figure", "id"]);

const LETTERS = "etaoinsrhldcumfpgwybvk";

export function paintText(role: PaintRole, at = 0): string {
	const lengths = LENGTHS[role];
	const length = lengths[Math.abs(at) % lengths.length] ?? 0;
	if (DIGITS.has(role)) return "0".repeat(length);
	let seed = Math.abs(at) + 1;
	const next = (to: number) => {
		seed = (seed * 1103515245 + 12345) % 2147483648;
		return seed % to;
	};
	let text = "";
	while (text.length < length) {
		const word = Array.from(
			{ length: 3 + next(5) },
			() => LETTERS[next(LETTERS.length)],
		).join("");
		text += text ? ` ${word}` : word;
	}
	return text.slice(0, length).trimEnd().padEnd(length, "e");
}

export function paintShape(role: PaintRole, at = 0, locale?: string): string {
	const text = paintText(role, at);
	return role === "figure" ? groupZeros(text, locale) : text;
}

/** Runs a region over an item; while `painted`, a region that throws on the stand-in answers the stand-in in its place. */
export function painting<T, R>(
	painted: boolean,
	fn: (item: T) => R,
	item: T,
): R;
export function painting(
	painted: boolean,
	fn: (item: unknown) => unknown,
	item: unknown,
): unknown {
	if (!painted) return fn(item);
	try {
		return fn(item);
	} catch {
		return item;
	}
}
