import { ANSWER, text } from "./shared.ts";

export const ITEM_PILL =
	"rounded-chip border border-edge bg-surface px-gap gap-gap text-ink-body";

export const ITEM_PILL_GLYPH = "shrink-0 text-ink-meta";

export const ITEM_FACT_HIT = `group min-h-target min-w-target -my-[calc((var(--spacing-target)-1lh)/2)] focus-visible:outline-none ${text({ role: "caption" })}`;

export const ITEM_PILL_ACT = `group-hover:bg-wash-hover group-active:bg-wash-press in-data-[modality=keyboard]:group-focus-visible:outline-2 group-focus-visible:outline-ring ${ANSWER}`;
