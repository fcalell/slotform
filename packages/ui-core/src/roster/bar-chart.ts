import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { CARD_PART, EDGE_SPACE, matrix, TRAVEL } from "./shared.ts";

export const barChartEntry: RosterEntry = {
	states: ["rest", "loading", "empty", "error"],
};

const FILL_Y =
	"origin-bottom scale-y-(--fill) -translate-y-(--stack) starting:scale-y-0 transition-[scale,translate,background-color] [transition-duration:var(--transition-duration-slow),var(--transition-duration-slow),var(--transition-duration-base)] ease-in-out";

const TRAVEL_Y = `translate-y-(--travel) ${TRAVEL}`;

const CHART_BAND = matrix({
	base: "",
	variants: {
		kind: {
			grid: "border-edge",
			axis: EDGE_SPACE,
		},
		rule: {
			top: "border-t",
			both: "border-y",
		},
	},
	defaultVariants: { kind: "grid", rule: "top" },
});
export const chartBand = cva(CHART_BAND.base, CHART_BAND);

const CHART_FILL = matrix({
	base: "forced-color-adjust-none",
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
export const chartFill = cva(CHART_FILL.base, CHART_FILL);

export const CHART = `gap-stack ${CARD_PART}`;
export const CHART_HEAD = "gap-gap";
export const CHART_TOTAL = "gap-gap";
export const CHART_KEYS = "gap-x-stack gap-y-gap";
export const CHART_KEY = "gap-gap";
export const CHART_KEY_DOT = "size-dot rounded-full";
export const CHART_BODY = "gap-gap";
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
export const CHART_MISSING =
	"absolute inset-0 border border-dashed border-edge-strong";
