import { cva } from "class-variance-authority";
import type { Route } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, FILL_X, matrix, TRAVEL } from "./shared.ts";

export const statsEntry: RosterEntry = {
	states: ["rest", "loading", "error"],
};

export interface CountLink {
	/** What is counted: a word that wraps. */
	label: string;
	/** The count; zero is drawn. */
	value: number;
	/** The list the count leads to. */
	href: Route;
}

export type StatSpec = {
	/** What the figure counts: a short phrase that wraps. */
	label: string;
	/** The figure, drawn tabular; zero is drawn. */
	value: number;
	/** A sentence under the figure that wraps. */
	line?: string;
} & (
	| ({
			/** What the figure counts, drawn beside it: a word that wraps. */
			unit?: string;
			/** Not with a plain count. */
			bound?: never;
			/** Not with a plain count. */
			mark?: never;
	  } & (
			| {
					/** Sub-counts drawn as links under the figure; not with `href`. */
					counts?: readonly CountLink[];
					/** Not with `counts`. */
					href?: never;
			  }
			| {
					/** Makes the whole cell a link to this list, a chevron at its label's end; not with `counts`. */
					href: Route;
					/** Not with `href`. */
					counts?: never;
			  }
	  ))
	| {
			/** The limit the value is a share of; with `goal`, the target the value reaches. */
			bound: number;
			/** Marks the bound as a target to reach rather than a limit to stay under: the fill never turns amber or over. */
			goal?: true;
			/** A tick across the bar at this value, where the fill turns amber. */
			mark?: MeterMark;
			/** Sub-counts drawn as links under the bar. */
			counts?: readonly CountLink[];
			/** Not with `bound`. */
			unit?: never;
			/** Not with `bound`. */
			href?: never;
	  }
);

export interface MeterMark {
	/** The value on the bar's scale where the tick stands. */
	value: number;
}

export const TRAVEL_X = `translate-x-(--travel) ${TRAVEL}`;

export const METER = "gap-gap";

export const METER_MARK =
	"w-[calc(2*var(--spacing-hairline))] bg-ink-body -inset-y-gap -translate-x-1/2";
export const COUNT_LINKS = "gap-x-gap";

export const STATS = "relative rounded-card bg-surface";
export const STATS_CELL = `gap-gap p-pad border-t border-l border-edge ${ANSWER}`;
export const STATS_EDGE = "absolute inset-0 rounded-card border border-edge";
export const STATS_FIGURE = "gap-gap";
export const STATS_OPENS = "shrink-0 text-ink-mark";

const METER_FILL = matrix({
	base: `size-full ${FILL_X}`,
	variants: {
		level: {
			under: "bg-ink-meta",
			near: "bg-chip-amber",
			over: "bg-danger",
			met: "bg-ok",
		},
	},
	defaultVariants: { level: "under" },
});
export const meterFill = cva(METER_FILL.base, METER_FILL);

export const METER_TRACK = "h-gap rounded-chip bg-fill-neutral";
