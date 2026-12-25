import type { PxWidth } from "../tokens.ts";
import type { Fact, OptionPick, Route, Run } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { BAR_HEIGHT, ROWS_HOST, WIDE_SPANS } from "./shared.ts";

export const paneEntry: RosterEntry = {
	states: ["rest", "loading", "empty", "error", "busy", "stale", "paused"],
};

/** A record head's fact: the base kinds and what only a head acts on. */
export type RecordFact<V extends string | null = string> =
	| Fact
	| {
			/** The words of the pill (a short phrase). */
			label: Run;
			/** Opens a sheet; the fact is an outlined pill with a chevron. */
			onOpen: () => void;
	  }
	| {
			/** The words of the linked badge (a short phrase). */
			label: Run;
			/** Where the badge goes. */
			href: Route;
			/** Not given with `href`. */
			onOpen?: never;
	  }
	| {
			/** A status that moves: a pick whose options carry states, drawn as its own control pill. */
			pick: OptionPick<V>;
	  }
	| {
			/** The number drawn beside the label. */
			count: number;
			/** The word the count stands beside (a short phrase). */
			label: string;
	  };

export const ITEM_HEADER = "gap-gap";
export const ITEM_HEADER_PICTURE = "gap-stack";

export const TITLE_CODE = "font-mono";

export const PAGE_HEAD = "px-page border-b border-edge bg-old-surface";
export const PAGE_TOP_BAR = `gap-gap py-gap ${BAR_HEIGHT}`;
const THREE_FIFTHS = "max-w-3/5";
export const PAGE_WITHIN = `text-ink-meta ${THREE_FIFTHS}`;
export const PAGE_WITHIN_SEP = "text-ink-mark px-gap before:content-['/']";
export const PAGE_CONTEXT = THREE_FIFTHS;
export const PAGE_BODY = "gap-section p-page";

export const PAGE_BODY_OVER_FOOT = "pb-section";
export const PAGE_BODY_UNDER_TOAST =
	"in-[main:has([data-toast])]:pb-[calc(2*var(--spacing-control)+2*var(--spacing-gap)+2*var(--spacing-page))]";

export const ROWS_MEASURED = `${ROWS_HOST} [grid-template-columns:fit-content(var(--container-measure-short))_minmax(0,1fr)_max(0px,calc(100%-var(--body-measure)))] col-span-2 *:col-span-2 ${WIDE_SPANS} gap-x-0`;

export const PAGE_TITLE_FLOOR = "min-w-2/5 basis-0";
export const PAGE_ACT_WIDTH: PxWidth = "popover";
export const PAGE_ACT = `min-w-0 max-w-${PAGE_ACT_WIDTH}`;
export const PAGE_INTRO = "text-ink-meta";

export const PAGE_BODY_UNDER_FLOAT =
	"place-max-tablet:pb-[calc(var(--spacing-control)+2*var(--spacing-page))]";
export const PAGE_FLOAT = "p-page";
export const PAGE_FLOAT_ACT = "rounded-control shadow-float";

export const FOOT_DOCKED =
	"border-t border-edge-raised bg-raised px-page py-gap max-h-full min-h-0";

export const PAGE_INSPECTOR =
	"border-s border-edge-raised bg-raised px-page py-gap";
