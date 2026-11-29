import { tuned } from "./paint.ts";
import { EASING, type Easing } from "./tokens.ts";

const WINDOW = 100;

export interface Sample {
	at: number;
	value: number;
}

export function position(delta: number, away: 1 | -1): number {
	return Math.max(0, delta * away);
}

export function velocity(
	samples: readonly Sample[],
	away: 1 | -1,
	now: number,
): number {
	const recent = samples.filter((sample) => now - sample.at <= WINDOW);
	const first = recent[0];
	const last = recent.at(-1);
	if (!first || !last || last.at === first.at) return 0;
	return ((last.value - first.value) * away) / (last.at - first.at);
}

export function release(
	position: number,
	speed: number,
	extent: number,
): "away" | "back" {
	if (speed >= tuned.fling) return "away";
	if (speed <= -tuned.fling) return "back";
	return position >= extent * tuned.reach ? "away" : "back";
}

function bezier(
	[x1, y1, x2, y2]: readonly [number, number, number, number],
	x: number,
): number {
	const at = (t: number, a: number, b: number) =>
		3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;
	const slope = (t: number, a: number, b: number) =>
		3 * a * (1 - t) ** 2 + 6 * (b - a) * (1 - t) * t + 3 * (1 - b) * t ** 2;
	let t = x;
	for (let i = 0; i < 8; i++) {
		const error = at(t, x1, x2) - x;
		const rate = slope(t, x1, x2);
		if (Math.abs(error) < 1e-6 || rate < 1e-6) break;
		t -= error / rate;
	}
	let low = 0;
	let high = 1;
	for (let i = 0; i < 24 && Math.abs(at(t, x1, x2) - x) > 1e-6; i++) {
		if (at(t, x1, x2) < x) low = t;
		else high = t;
		t = (low + high) / 2;
	}
	return at(t, y1, y2);
}

export function eased(curve: Easing, progress: number): number {
	if (progress <= 0) return 0;
	if (progress >= 1) return 1;
	return bezier(EASING[curve], progress);
}

export function mix(from: number, to: number, progress: number): number {
	return from + (to - from) * progress;
}
