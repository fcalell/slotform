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

export const COLUMN = { width: 2, gap: 1, head: 2 } as const;

export function columnCount(width: number): number {
	return Math.max(
		1,
		Math.floor((width + COLUMN.gap) / (COLUMN.width + COLUMN.gap)),
	);
}

export interface ColumnBox {
	left: number;
	top: number;
	width: number;
	height: number;
}

export function columnBoxes(
	reduced: Columns,
	width: number,
	height: number,
	ratio: number,
): ColumnBox[] {
	const count = reduced.high.length;
	const step = width / count;
	const middle = height / 2;
	const pixel = 1 / ratio;
	const boxes: ColumnBox[] = [];
	for (let index = 0; index < count; index++) {
		const left = snap(index * step, ratio);
		const right = snap((index + 1) * step - COLUMN.gap, ratio);
		const top = middle - (reduced.high[index] ?? 0) * middle;
		const bottom = middle - (reduced.low[index] ?? 0) * middle;
		boxes.push({
			left,
			top,
			width: Math.max(pixel, right - left),
			height: Math.max(pixel, bottom - top),
		});
	}
	return boxes;
}

export function headAt(share: number, width: number, ratio: number): number {
	return Math.min(
		width - COLUMN.head,
		Math.max(0, snap(share * width - COLUMN.head / 2, ratio)),
	);
}

function snap(value: number, ratio: number): number {
	return Math.round(value * ratio) / ratio;
}

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function shareOf(at: number, duration: number): number {
	return duration > 0 ? clamp(at / duration, 0, 1) : 0;
}

export function momentAt(x: number, width: number, duration: number): number {
	return width > 0 ? clamp(x / width, 0, 1) * duration : 0;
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

export type WaveformFit = "bar" | "record";
