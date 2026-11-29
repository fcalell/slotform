import type { Route } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER } from "./shared.ts";

export const statsEntry: RosterEntry = {
	states: ["rest", "loading", "error"],
};

export interface CountLink {
	label: string;
	value: number;
	href: Route;
}

export type StatSpec = {
	label: string;
	value: number;
	line?: string;
} & (
	| ({
			unit?: string;
			bound?: never;
			mark?: never;
	  } & (
			| { counts?: readonly CountLink[]; href?: never }
			| { href: Route; counts?: never }
	  ))
	| {
			bound: number;
			goal?: true;
			mark?: MeterMark;
			counts?: readonly CountLink[];
			unit?: never;
			href?: never;
	  }
);

export interface MeterMark {
	value: number;
}

export const TRAVEL_X =
	"translate-x-(--travel) transition-[translate] duration-slow ease-in-out";

export const METER = "gap-gap";

export const METER_MARK =
	"w-[calc(2*var(--spacing-hairline))] bg-ink-body -inset-y-gap -translate-x-1/2";
export const COUNT_LINKS = "gap-x-gap";

export const STATS = "relative rounded-card bg-surface";
export const STATS_CELL = `gap-gap p-pad border-t border-l border-edge ${ANSWER}`;
export const STATS_EDGE = "absolute inset-0 rounded-card border border-edge";
export const STATS_FIGURE = "gap-gap";
export const STATS_OPENS = "shrink-0 text-ink-mark";
