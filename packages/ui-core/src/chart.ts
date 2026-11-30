import { sizeOf } from "./scales.ts";
import { CHART_SERIES, SANS_ADVANCE } from "./tokens.ts";

export const BANDS = 4;

export const CHART_REGIONS = 7;

export function chartRegions(bars: number): number {
	return Math.max(bars, CHART_REGIONS);
}

export function tickReach(metaLine: number): number {
	return metaLine / 2;
}

export function factReach(target: number, metaLine: number): number {
	return (target - metaLine) / 2;
}

export interface ChartScale {
	readonly step: number;
	readonly bands: number;
	readonly top: number;
	readonly floor: number;
}

export function chartScale(
	peaks: readonly number[],
	figures: readonly number[] = peaks,
): ChartScale {
	const peak = Math.max(0, ...peaks);
	const step = peak <= 0 ? 1 : niceOf(peak / BANDS);
	if (step < 1 && figures.every(Number.isInteger)) {
		const bands = Math.max(1, Math.ceil(peak));
		return { step: 1, bands, top: bands, floor: 0 };
	}
	return { step, bands: BANDS, top: step * BANDS, floor: 0 };
}

const magnitudeOf = (value: number) => 10 ** Math.floor(Math.log10(value));

function niceOf(raw: number): number {
	const magnitude = magnitudeOf(raw);
	return tidy(Math.ceil(raw / magnitude) * magnitude);
}

const tidy = (value: number) => Number(value.toPrecision(12));

const ROUND = [1, 2, 5, 10] as const;

function roundOf(raw: number): number {
	const magnitude = magnitudeOf(raw);
	const times = ROUND.find((one) => tidy(one * magnitude) >= raw) ?? 10;
	return tidy(times * magnitude);
}

export function levelScale(readings: readonly number[]): ChartScale {
	const figures = readings.filter(Number.isFinite);
	if (figures.length === 0) return chartScale([]);
	const low = Math.min(...figures);
	const high = Math.max(...figures);
	const span = high - low;
	const whole = figures.every(Number.isInteger);
	const flat = Math.max(Math.abs(high), Math.abs(low)) || 1;
	let step = span > 0 ? roundOf(span / (BANDS - 1)) : magnitudeOf(flat) / 10;
	if (whole && step < 1) step = 1;
	for (;;) {
		const middle = (low + high) / 2;
		let floor = tidy(Math.round((middle - (BANDS * step) / 2) / step) * step);
		if (floor >= low) floor = tidy(floor - step);
		if (low >= 0 && floor < 0) floor = 0;
		const top = tidy(floor + BANDS * step);
		if (top > high) return { step, bands: BANDS, top, floor };
		step = roundOf(tidy(step * 1.5));
	}
}

export function chartShare(
	value: number,
	scale: Pick<ChartScale, "floor" | "top">,
): number {
	const run = scale.top - scale.floor;
	return run > 0 ? (value - scale.floor) / run : 0;
}

const TIME_STRIDES = [1, 2, 6, 12];

export const TIME_SPACE = 2;

export function timeSpace(index: number, count: number): number | undefined {
	if (index <= 0 || index >= count - 1) return undefined;
	let stride = 1;
	for (let at = 1; ; at += 1) {
		const next = TIME_STRIDES[at] ?? stride * 2;
		if (next > index || index % next !== 0) break;
		stride = next;
	}
	return Math.min(stride, count - 1 - index);
}

/** What a chart's values count: one word (`requests`), `{ one, other }` for a unit that takes a plural, or `{ currency }` for money. */
export type ChartUnit =
	| string
	| { readonly one: string; readonly other: string }
	| { readonly currency: string };

export function currencyOf(unit: ChartUnit | undefined): string | undefined {
	return typeof unit === "object" && "currency" in unit
		? unit.currency
		: undefined;
}

export function unitOf(unit: ChartUnit, count: number): string | undefined {
	if (typeof unit === "string") return unit;
	if ("currency" in unit) return undefined;
	return count === 1 ? unit.one : unit.other;
}

export function levelUnit(unit: ChartUnit | undefined): boolean {
	if (typeof unit !== "string") return false;
	const word = unit.trim();
	return word === "%" || word === "‰" || word.startsWith("°");
}

export function unitSymbol(unit: ChartUnit | undefined): string | undefined {
	return typeof unit === "string" && levelUnit(unit) ? unit.trim() : undefined;
}

interface HeadBar {
	readonly value: number;
	readonly parts?: Readonly<Record<string, number>>;
}

export const partOf = (bar: HeadBar, key: string) => bar.parts?.[key] ?? 0;

export interface ChartSpan {
	readonly low: number;
	readonly high: number;
}

export interface ChartHead {
	readonly total: ChartSpan;
	readonly parts: readonly ChartSpan[];
}

const one = (value: number): ChartSpan => ({ low: value, high: value });

function spanOf(values: readonly number[]): ChartSpan {
	if (values.length === 0) return one(0);
	return { low: Math.min(...values), high: Math.max(...values) };
}

export function chartHead(
	series: readonly HeadBar[],
	keys: readonly string[],
	level: boolean,
): ChartHead {
	if (level)
		return {
			total: spanOf(series.map((bar) => bar.value)),
			parts: keys.map((key) => spanOf(series.map((bar) => partOf(bar, key)))),
		};
	return {
		total: one(series.reduce((sum, bar) => sum + bar.value, 0)),
		parts: keys.map((key) =>
			one(series.reduce((sum, bar) => sum + partOf(bar, key), 0)),
		),
	};
}

export function spanFlat(
	span: ChartSpan,
	write: (value: number) => string,
): boolean {
	return write(span.low) === write(span.high);
}

export function spanText(
	span: ChartSpan,
	write: (value: number) => string,
): string {
	const high = write(span.high);
	const low = write(span.low);
	return low === high ? high : `${low}–${high}`;
}

export function spanUnit(unit: ChartUnit, span: ChartSpan): string | undefined {
	if (unitSymbol(unit)) return undefined;
	if (span.low !== span.high && typeof unit === "object" && "other" in unit)
		return unit.other;
	return unitOf(unit, span.high);
}

export function lifts(values: readonly number[]): number[] {
	let drawn = 0;
	return values.map((value) => {
		const under = drawn;
		if (value > 0) drawn += 1;
		return under;
	});
}

export function band(index: number, bands: number) {
	return index === bands - 1 ? "both" : "top";
}

export function mark(at: number) {
	return CHART_SERIES[at % CHART_SERIES.length] ?? CHART_SERIES[0];
}

export interface Bar {
	key: string;
	value: number;
	parts?: Readonly<Record<string, number>>;
	partial?: boolean;
	selected?: boolean;
}

export function axisStride(
	count: number,
	width: number | undefined,
	longest: number,
	metaSize = sizeOf("desktop", "meta"),
): number {
	if (!width || count <= 1 || longest <= 0) return 1;
	const region = width / count;
	return Math.max(
		1,
		Math.ceil(((longest + 1) * SANS_ADVANCE * metaSize) / region),
	);
}

export function categoryGroups(
	count: number,
	stride: number,
): { from: number; span: number }[] {
	const size = Math.max(1, stride);
	return Array.from({ length: Math.ceil(count / size) }, (_, group) => {
		const from = group * size;
		return { from, span: Math.min(size, count - from) };
	});
}
