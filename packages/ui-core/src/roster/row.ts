import { cva } from "class-variance-authority";
import type { ChipFamily } from "../tokens.ts";
import { ANSWER, matrix, ROW_WASH, SUBGRID } from "./shared.ts";

const ROW = matrix({
	base: `gap-gap px-pad py-gap rounded-row in-[.card-clips]:rounded-none ${ANSWER}`,
	variants: {
		state: ROW_WASH,
	},
	defaultVariants: { state: "rest" },
});
export const row = cva(ROW.base, ROW);

const ROW_TITLE = matrix({
	base: "text-old-body leading-old-body font-normal",
	variants: {
		lines: {
			name: "text-ink-body",
			dim: "text-ink-meta",
		},
	},
	defaultVariants: { lines: "name" },
});
export const rowTitle = cva(ROW_TITLE.base, ROW_TITLE);

const ROW_MARK = matrix({
	base: "flex size-icon-control shrink-0 items-center justify-center rounded-chip",
	variants: {
		family: {
			red: "bg-chip-red-soft text-chip-red-ink",
			amber: "bg-chip-amber-soft text-chip-amber-ink",
			green: "bg-chip-green-soft text-chip-green-ink",
			teal: "bg-chip-teal-soft text-chip-teal-ink",
			violet: "bg-chip-violet-soft text-chip-violet-ink",
			pink: "bg-chip-pink-soft text-chip-pink-ink",
			neutral: "bg-chip-neutral-soft text-chip-neutral-ink",
		} satisfies Record<ChipFamily, string>,
	},
});
export const rowMark = cva(ROW_MARK.base, ROW_MARK);

export const ROW_BOX = "relative flex items-center min-h-row";

export const ROW_LEADING =
	"shrink-0 me-[calc(var(--spacing-pad)-var(--spacing-gap))]";

export const ROW_LEADING_STATUS = "shrink-0";

export const ROW_TITLE_LINE = "gap-gap";

export const ROW_INLINE = "gap-gap";

export const ROW_TRAILING =
	"tabular-nums text-meta leading-meta font-normal text-ink-meta";

export const ROW_CURRENT_BAR =
	"shadow-[inset_calc(3*var(--spacing-hairline))_0_0_var(--color-accent)] rounded-s-none forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[CanvasText]";

export const ROW_PROGRESS = "w-full pt-badge";

export const YIELDS_LAST_EACH = "*:shrink-[0.0001]";

export const ROW_END = "gap-gap";

export const ROW_TEXT_FLOOR = "basis-2/5 shrink";

export const ROW_MARKS = "gap-gap";

export const ROW_WARNING = "text-warn";

export const ROW_RING = "size-dot shrink-0 rounded-full border border-ink-meta";

export const ROW_RING_FILLED = "bg-ink-meta";

export const ROW_FLAG = "text-ink-meta";

export const ROW_ACTS = "gap-gap";

export const BADGE =
	"min-w-0 max-w-full gap-gap rounded-badge bg-fill-badge px-gap";

export const BADGE_WORDS = "min-w-0 truncate text-ink-meta";

export const BADGE_LINE = "min-w-0 flex-wrap gap-badge";

export const BADGE_RING =
	"size-[calc(2*var(--spacing-badge))] shrink-0 items-center justify-center rounded-full border border-ink-meta";

export const BADGE_RING_CENTRE = "size-badge rounded-full bg-ink-meta";

export const DEFINITION_ASIDE =
	"definitions-stacked:flex-row definitions-stacked:items-center";

export const DEFINITION_ASIDE_LABEL = "min-w-min shrink-3";

export const DEFINITION_ASIDE_LINE = "definitions-stacked:grow";

export const DEFINITION_BOX = `min-h-control ${SUBGRID} gap-x-stack items-center definitions-stacked:flex definitions-stacked:flex-col definitions-stacked:items-stretch`;

export const DEFINITION_LINE = "gap-gap";

export const DEFINITION_LABEL = "flex";

export const DEFINITION_NAME =
	"text-ink-meta flex items-center min-h-line-body tabular-nums";

export const DEFINITION_ABSENT = "text-ink-meta";

export const ROW_RETRY = "size-control";

export const TREE_RAIL = "w-stack border-r border-edge";

export const TREE_BLEED = "-my-gap";

export function rowTitleLines(
	dim: boolean,
): keyof (typeof ROW_TITLE)["variants"]["lines"] {
	return dim ? "dim" : "name";
}
