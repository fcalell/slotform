import { PAGE_ACT_WIDTH, PAGE_TITLE_FLOOR } from "./roster/pane.ts";
import { PILL_WIDTH } from "./roster/picker.ts";
import { ROW_TEXT_FLOOR } from "./roster/row.ts";
import { sizeOf, sizePx, spacingOf, widthPx } from "./scales.ts";
import {
	DENSITIES,
	type Density,
	KNOB_DEFAULTS,
	MEASURE_CHARACTERS,
	SANS_ADVANCE,
} from "./tokens.ts";

const ACTS_STAND = 1;

export function actsSplit<T>(acts: readonly T[]): {
	standing: readonly T[];
	folded: readonly T[];
} {
	return {
		standing: acts.slice(0, ACTS_STAND),
		folded: acts.slice(ACTS_STAND),
	};
}

function shareOf(name: string, classes: string, utility: string): number {
	const [, over, under] =
		new RegExp(`\\b${utility}-(\\d+)/(\\d+)\\b`).exec(classes) ?? [];
	if (over === undefined || under === undefined) {
		throw new Error(`${name} holds no fractional ${utility}`);
	}
	return Number(over) / Number(under);
}

const TEXT_FLOOR = shareOf("ROW_TEXT_FLOOR", ROW_TEXT_FLOOR, "basis");
const CHARACTERS = MEASURE_CHARACTERS["measure-short"] * SANS_ADVANCE;
export function rowOneLine(size = KNOB_DEFAULTS.size): number {
	const gap = spacingOf("desktop", "gap", size);
	const text =
		CHARACTERS *
			(sizeOf("desktop", "body", size) + sizeOf("desktop", "meta", size)) +
		gap;
	const end = 2 * CHARACTERS * sizeOf("desktop", "caption", size) + gap;
	return Math.ceil(Math.max(text / TEXT_FLOOR, end / (1 - TEXT_FLOOR)));
}

const RULE_TERM_CHARACTERS = 12;
export function rulesOneRow(size = KNOB_DEFAULTS.size): number {
	const gap = spacingOf("desktop", "gap", size);
	const control = sizePx("desktop", "control", size);
	const term =
		RULE_TERM_CHARACTERS * SANS_ADVANCE * sizeOf("desktop", "body", size) +
		2 * spacingOf("desktop", "pad", size) +
		gap +
		control;
	return Math.ceil(2 * term + 2 * control + 3 * gap);
}

export function definitionsOneRow(size = KNOB_DEFAULTS.size): number {
	const stack = spacingOf("desktop", "stack", size);
	const page = spacingOf("desktop", "page", size);
	return Math.ceil(
		2 * CHARACTERS * sizeOf("desktop", "body", size) + stack + 2 * page,
	);
}

const TITLE_FLOOR = shareOf("PAGE_TITLE_FLOOR", PAGE_TITLE_FLOOR, "min-w");
const TRAIL_FOLDS = 3;

function besideTitle(held: number, density: Density, size: number): number {
	return Math.ceil(
		held / (1 - TITLE_FLOOR) + 2 * spacingOf(density, "page", size),
	);
}

export function trailSplit<T>(above: readonly T[]): {
	folds: readonly T[];
	near: T | undefined;
} {
	return { folds: above.slice(0, -1), near: above.at(-1) };
}

export function trailWhole(size = KNOB_DEFAULTS.size): number {
	const body = sizeOf("desktop", "body", size);
	const slash = SANS_ADVANCE * body + 2 * spacingOf("desktop", "gap", size);
	const trail = TRAIL_FOLDS * (CHARACTERS * body + slash);
	return besideTitle(trail, "desktop", size);
}

const BAR_GLYPHS = 2;
const BAR_GAPS = 4;
function barWhole(act: (density: Density) => number, size: number): number {
	return Math.max(
		...DENSITIES.map((density) => {
			const held =
				BAR_GLYPHS * sizePx(density, "control", size) +
				act(density) +
				widthPx(PILL_WIDTH, size) +
				BAR_GAPS * spacingOf(density, "gap", size);
			return besideTitle(held, density, size);
		}),
	);
}

export function contextWhole(size = KNOB_DEFAULTS.size): number {
	return barWhole((density) => sizePx(density, "control", size), size);
}

export function actLabelWhole(size = KNOB_DEFAULTS.size): number {
	return barWhole(() => widthPx(PAGE_ACT_WIDTH, size), size);
}

export function actsStackedMax(size = KNOB_DEFAULTS.size): number {
	return widthPx("auth", size);
}

export const ROW_TITLE_LINES = 3;
