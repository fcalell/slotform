import { createStore } from "./store.ts";
import type { LoadingRegion } from "./tokens.ts";

const CLASSES: Record<LoadingRegion, string> = {
	text: "abcdefghijklmnopqrstuvwxyz",
	figure: "0123456789",
	id: "0123456789abcdef",
};

const DIGIT = /\p{Nd}/u;
const LETTER = /\p{L}/u;

function mix(a: number, b: number, c: number): number {
	let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b);
	h ^= Math.imul(c | 0, 0xc2b2ae35);
	h ^= h >>> 15;
	h = Math.imul(h, 0x2c1b3c6d);
	h ^= h >>> 12;
	h = Math.imul(h, 0x297a2d39);
	h ^= h >>> 15;
	return h >>> 0;
}

export function seedOf(id: string): number {
	let seed = 0;
	for (let at = 0; at < id.length; at++)
		seed = mix(seed, id.charCodeAt(at), at);
	return seed;
}

const CADENCE = { min: 1, max: 2.5 } as const;

function cadence(seed: number, at: number): number {
	return (
		CADENCE.min + ((mix(seed, at, 1) % 151) / 150) * (CADENCE.max - CADENCE.min)
	);
}

function pick(
	kind: LoadingRegion,
	seed: number,
	at: number,
	tick: number,
): string {
	const set = CLASSES[kind];
	const phase = (mix(seed, at, 2) % 100) / 100;
	const epoch = Math.floor(
		(tick + phase * cadence(seed, at)) / cadence(seed, at),
	);
	return set[mix(seed, at, 3 + epoch) % set.length] as string;
}

export function frame(
	kind: LoadingRegion,
	shape: string,
	tick: number,
	seed = 0,
): string {
	return Array.from(shape, (char, at) =>
		DIGIT.test(char) || LETTER.test(char) ? pick(kind, seed, at, tick) : char,
	).join("");
}

export function lockedAt(
	elapsed: number,
	length: number,
	duration: number,
): number {
	if (duration <= 0 || elapsed >= duration) return length;
	if (elapsed <= 0) return 0;
	return Math.min(length, Math.floor((elapsed / duration) * length));
}

export function decode(
	value: string,
	locked: number,
	tick: number,
	seed = 0,
	rtl = false,
): string {
	const chars = Array.from(value);
	return chars
		.map((char, at) => {
			const reached = rtl ? chars.length - 1 - at : at;
			if (reached < locked) return char;
			if (DIGIT.test(char)) return pick("figure", seed, at, tick);
			if (LETTER.test(char)) return pick("id", seed, at, tick);
			return char;
		})
		.join("");
}

export function busy(tick: number, seed = 0): string {
	return frame("id", "000", tick, seed);
}

export const BUSY_STILL = "···";

export function groupZeros(zeros: string, locale?: string): string {
	if (!/^0+$/.test(zeros)) return zeros;
	const grouped = new Intl.NumberFormat(locale).format(
		10 ** (zeros.length - 1),
	);
	return grouped.replace(/\p{Nd}/gu, "0");
}

export interface Ticker {
	subscribe(listener: (tick: number) => void): () => void;
	now(): number;
	readonly size: number;
}

export function createTicker(interval: () => number): Ticker {
	let handle: ReturnType<typeof setTimeout> | undefined;
	const ticks = createStore(0, {
		source: (store) => {
			const step = () => {
				store.set(store.get() + 1);
				handle = store.size > 0 ? setTimeout(step, interval()) : undefined;
			};
			handle = setTimeout(step, interval());
			return () => {
				clearTimeout(handle);
				handle = undefined;
			};
		},
	});
	return {
		subscribe: (listener) => ticks.subscribe(() => listener(ticks.get())),
		now: ticks.get,
		get size() {
			return ticks.size;
		},
	};
}
