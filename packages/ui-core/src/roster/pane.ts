import type { Fact, OptionPick, Route, Run } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { FIGURES, ROWS_HOST, TEXT, WIDE_SPANS } from "./shared.ts";

export const paneEntry: RosterEntry = {
	states: ["rest", "loading", "empty", "error", "busy", "stale", "paused"],
};

export type RecordFact<V extends string | null = string> =
	| Fact
	| { label: Run; onOpen: () => void }
	| { label: Run; href: Route; onOpen?: never }
	| { pick: OptionPick<V> }
	| { count: number; label: string };

export const ITEM_HEADER = "gap-gap";
export const ITEM_HEADER_PICTURE = "gap-stack";

export const ITEM_FACT = "gap-gap";

export const ITEM_OVERLINE = `${TEXT.variants.role.meta} ${FIGURES}`;

export const TITLE_CODE = "font-mono";

export const PAGE_HEAD = "px-page border-b border-edge bg-surface";
export const PAGE_HEAD_SPACE = "pt-pad";
export const PAGE_TOP_BAR =
	"gap-gap py-gap min-h-[calc(var(--spacing-control)+2*var(--spacing-gap))]";
export const PAGE_WITHIN = "text-ink-meta";
export const PAGE_WITHIN_SEP = "text-ink-mark px-gap before:content-['/']";
export const PAGE_TOP_BAR_START =
	"-ms-[calc((var(--spacing-control)-var(--spacing-icon-control))/2)]";
export const PAGE_TOP_BAR_END =
	"-me-[calc((var(--spacing-control)-var(--spacing-icon-control))/2)]";

export const PAGE_CONTEXT = "max-w-3/5";
export const PAGE_BODY = "gap-section p-page";

export const PAGE_BODY_OVER_FOOT = "pb-section";
export const PAGE_BODY_TOAST_SPACE =
	"pb-[calc(2*var(--spacing-control)+2*var(--spacing-gap)+2*var(--spacing-page))]";
export const PAGE_BODY_UNDER_TOAST =
	"in-[main:has([data-toast])]:pb-[calc(2*var(--spacing-control)+2*var(--spacing-gap)+2*var(--spacing-page))]";

export const ROWS_MEASURED = `${ROWS_HOST} [grid-template-columns:fit-content(var(--container-measure-short))_minmax(0,1fr)_max(0px,calc(100%-var(--container-reading)))] col-span-2 *:col-span-2 ${WIDE_SPANS} gap-x-0`;
