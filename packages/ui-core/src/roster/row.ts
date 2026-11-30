import { cva } from "class-variance-authority";
import type { ChipFamily } from "../tokens.ts";
import { ANSWER, matrix, ROW_WASH } from "./shared.ts";

const ROW = matrix({
	base: `gap-gap px-pad py-gap rounded-row ${ANSWER}`,
	variants: {
		state: ROW_WASH,
	},
	defaultVariants: { state: "rest" },
});
export const row = cva(ROW.base, ROW);

const ROW_TITLE = matrix({
	base: "text-body leading-body font-normal",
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
	base: "flex size-icon-control shrink-0 items-center justify-center rounded-chip whitespace-nowrap text-caption leading-caption font-semibold font-mono",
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

const ROW_STEP = matrix({
	base: "gap-gap text-meta leading-meta font-normal",
	variants: {
		state: {
			running: "text-ink-body",
			rest: "text-ink-meta",
		},
	},
	defaultVariants: { state: "rest" },
});
export const rowStep = cva(ROW_STEP.base, ROW_STEP);

export const ROW_BOX = "relative flex items-center min-h-row";

export const ROW_LEADING =
	"shrink-0 me-[calc(var(--spacing-pad)-var(--spacing-gap))]";

export const ROW_LEADING_STATUS = "shrink-0";

export const ROW_TITLE_LINE = "gap-gap";

export const ROW_INLINE = "gap-gap";

export const ROW_TRAILING =
	"tabular-nums text-meta leading-meta font-normal text-ink-meta";

export const ROW_META_LINE = "gap-x-gap";

export const ROW_CURRENT_BAR =
	"shadow-[inset_calc(3*var(--spacing-hairline))_0_0_var(--color-accent)] rounded-s-none";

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

export const ROW_STEPS = "gap-gap";

export const ROW_ENTRY = "gap-gap";

export const DEFINITION_ABSENT = "text-ink-meta";

export const ROW_RETRY = "size-control";

export const TREE_RAIL = "w-stack border-r border-edge";

export const TREE_BLEED = "-my-gap";

export function rowTitleLines(
	dim: boolean,
): keyof (typeof ROW_TITLE)["variants"]["lines"] {
	return dim ? "dim" : "name";
}
