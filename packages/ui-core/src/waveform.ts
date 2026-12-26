import type { Peaks } from "./descriptors.ts";

export const SEEK = { step: 5, fine: 1, page: 30 } as const;

export interface Columns {
	low: Float32Array;
	high: Float32Array;
}

export function columns(peaks: Peaks, count: number): Columns {
	const low = new Float32Array(Math.max(0, count));
	const high = new Float32Array(Math.max(0, count));
	const { values, paired } = peaks;
	const width = paired ? 2 : 1;
	const total = Math.floor(values.length / width);
	if (total === 0 || count <= 0) return { low, high };
	for (let at = 0; at < count; at++) {
		const from = Math.floor((at * total) / count);
		const to = Math.max(from + 1, Math.floor(((at + 1) * total) / count));
		let min = Number.POSITIVE_INFINITY;
		let max = Number.NEGATIVE_INFINITY;
		for (let index = from; index < Math.min(to, total); index++) {
			const lo = paired ? (values[index * 2] ?? 0) : -(values[index] ?? 0);
			const hi = paired ? (values[index * 2 + 1] ?? 0) : (values[index] ?? 0);
			if (lo < min) min = lo;
			if (hi > max) max = hi;
		}
		low[at] = clamp(min, -1, 0);
		high[at] = clamp(max, 0, 1);
	}
	return { low, high };
}

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function seekKey(
	key: string,
	shift: boolean,
	at: number,
	duration: number,
): number | undefined {
	const step = shift ? SEEK.fine : SEEK.step;
	switch (key) {
		case "ArrowLeft":
		case "ArrowDown":
			return clamp(at - step, 0, duration);
		case "ArrowRight":
		case "ArrowUp":
			return clamp(at + step, 0, duration);
		case "PageDown":
			return clamp(at - SEEK.page, 0, duration);
		case "PageUp":
			return clamp(at + SEEK.page, 0, duration);
		case "Home":
			return 0;
		case "End":
			return duration;
		default:
			return undefined;
	}
}
