import type { RosterEntry } from "./shared.ts";
import { build, CARD_PART, matrix } from "./shared.ts";

export const barChartEntry: RosterEntry = {
	props: ["label", "keys", "unit", "level", "bar", "items"],
	draws: [
		"CHART",
		"CHART_BAND",
		"CHART_BODY",
		"CHART_FILL",
		"CHART_GRID",
		"CHART_HEAD",
		"CHART_KEY",
		"CHART_KEYS",
		"CHART_KEY_DOT",
		"CHART_MAIN",
		"CHART_BAR",
		"CHART_LEVEL",
		"CHART_DOT",
		"CHART_PARTIAL",
		"CHART_SELECTED",
		"CHART_TICK_LANE",
		"CHART_TOTAL",
		"FIGURES",
		"LINE_BOX.role.meta",
		"TEXT.role.body",
		"TEXT.role.meta",
		"TEXT_STRONG.role.body",
		"PAINT.kind.box",
		"PAINT.kind.glyphs",
		"SCRAMBLE",

		"SWAP_IN",
		"SWAP_OUT",
	],
	states: ["rest", "loading", "empty", "error"],
	motion: ["value", "wait"],
	owns: {
		roles: ["body", "meta"],
		colors: ["ink-body", "ink-meta", "edge", "skeleton", "chart-"],
		radii: ["full", "chip"],
		spacing: ["stack", "gap"],
		sizes: ["control", "dot", "figures", "measure-short", "target"],
	},
};

const FILL_Y =
	"origin-bottom scale-y-(--fill) -translate-y-(--stack) starting:scale-y-0 transition-[scale,translate,background-color] [transition-duration:var(--transition-duration-slow),var(--transition-duration-slow),var(--transition-duration-base)] ease-in-out";

const TRAVEL_Y =
	"translate-y-(--travel) transition-[translate] duration-slow ease-in-out";

export const CHART_BAND = matrix({
	base: "",
	variants: {
		kind: {
			grid: "border-edge",
			axis: "border-transparent",
		},
		rule: {
			top: "border-t",
			both: "border-y",
		},
	},
	defaultVariants: { kind: "grid", rule: "top" },
});

export const CHART_FILL = matrix({
	base: "",
	variants: {
		series: {
			teal: "bg-chart-teal",
			violet: "bg-chart-violet",
			amber: "bg-chart-amber",
			pink: "bg-chart-pink",
			green: "bg-chart-green",
			red: "bg-chart-red",
			neutral: "bg-chart-neutral",
		},
	},
	defaultVariants: { series: "teal" },
});

export const chartBand = build(CHART_BAND);
export const chartFill = build(CHART_FILL);

export const CHART = `gap-stack ${CARD_PART}`;
export const CHART_HEAD = "gap-gap";
export const CHART_TOTAL = "gap-gap";
export const CHART_KEYS = "gap-x-stack gap-y-gap";
export const CHART_KEY = "gap-gap";
export const CHART_KEY_DOT = "size-dot rounded-full";
export const CHART_BODY = "gap-gap";
export const CHART_CONTROLS = 4;
export const CHART_GRID = "h-[calc(4*var(--spacing-control))]";
export const CHART_MAIN = "gap-gap";
export const CHART_TICK_LANE = "w-figures";

export const CHART_BAR = `absolute inset-0 ${FILL_Y}`;
export const CHART_LEVEL = `absolute inset-0 ${TRAVEL_Y}`;
export const CHART_DOT =
	"absolute inset-x-0 top-0 mx-auto size-dot rounded-full -translate-y-1/2";
export const CHART_PARTIAL =
	"[mask-image:repeating-linear-gradient(45deg,black_0,black_calc(2*var(--spacing-hairline)),transparent_calc(2*var(--spacing-hairline)),transparent_calc(4*var(--spacing-hairline)))]";
export const CHART_SELECTED = "bg-wash-selected";
