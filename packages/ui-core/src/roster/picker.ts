import { cva } from "class-variance-authority";
import type { PxWidth } from "../tokens.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, GIVE, matrix, PRESS, text } from "./shared.ts";

export const pickerEntry: RosterEntry = {
	states: [...PRESS, "loading", "selected"],
};

export const pickerListEntry: RosterEntry = {
	states: ["rest", "selected", "disabled"],
};

export const pickerSegmentsEntry: RosterEntry = {
	states: [...PRESS, "loading"],
};

/** One segment of a view switch. */
export interface ChoiceSegment<V extends string = string> {
	/** What choosing it picks. */
	value: V;
	/** Its word, up to the short measure. */
	label: string;
	/** Never set: a segment over a link is a toolbar's tab. */
	href?: never;
}

const RADIO_DOT =
	"transition-[scale] duration-fast ease-out data-starting-style:scale-0 data-ending-style:scale-0 data-ending-style:duration-instant";

const OPTION_RADIO = matrix({
	base: `size-icon-control rounded-full border ${ANSWER}`,
	variants: {
		state: {
			unchecked: "border-edge",
			checked: "border-toggle-on",
		},
	},
	defaultVariants: { state: "unchecked" },
});
export const optionRadio = cva(OPTION_RADIO.base, OPTION_RADIO);

const SEGMENT = matrix({
	base: `rounded-control min-h-control px-pad ${ANSWER} ${GIVE}`,
	variants: {
		state: {
			idle: "text-ink-meta",
			selected: "text-ink-body",
		},
	},
	defaultVariants: { state: "idle" },
});
export const segment = cva(SEGMENT.base, SEGMENT);

const SEGMENT_LABEL = matrix({
	base: `text-body leading-body ${ANSWER}`,
	variants: {
		state: {
			idle: "text-ink-meta font-normal",
			selected: "text-ink-body font-medium",
		},
	},
	defaultVariants: { state: "idle" },
});
export const segmentLabel = cva(SEGMENT_LABEL.base, SEGMENT_LABEL);

export const PICKER_BAR = "gap-gap text-ink-meta";
export const PICKER_PILL_FACE = "gap-gap text-ink-mark";

export const FIELD_QUIET =
	"border-transparent bg-transparent hover:bg-wash-hover";

export const CHIPS_RUN = "py-badge";
export const CHIPS_TRIGGER = "-my-hairline py-hairline";

export const OPTION_GROUP_LABEL = "px-pad pt-gap";

export const PICKER_EMPTY = "text-ink-meta";
export const PICKER_VALUE =
	"max-w-measure-short tabular-nums text-meta leading-meta font-normal text-ink-body";
export const PICKER_POPOVER = "w-popover";
export const PILL_WIDTH: PxWidth = "popover";
export const PICKER_PILL = `max-w-${PILL_WIDTH} hover:bg-wash-hover`;

export const ITEM_PILL_HIT = `group min-h-target min-w-target -my-[calc((var(--spacing-target)-1lh)/2-var(--spacing-hairline))] focus-visible:outline-none ${text({ role: "caption" })}`;

export const ITEM_PILL_STATE_ACT = `gap-gap group-hover:border-current group-active:border-current in-data-[modality=keyboard]:group-focus-visible:outline-2 group-focus-visible:outline-ring ${ANSWER}`;
export const ITEM_PILL_HEAD = "h-lh";

export const OPTION_LIST =
	"gap-gap p-gap rounded-card border border-edge bg-surface";
export const OPTION_LINE = "gap-gap";
export const OPTION_CHILDREN = "ms-icon-control px-pad pb-gap";
export const OPTION_INDENT = "ms-gap";
export const OPTION_RADIO_DOT = `size-dot rounded-full bg-toggle-on ${RADIO_DOT}`;
export const SEGMENTED_CONTROL = "rounded-control bg-group";
export const SEGMENT_TRACK = "gap-gap";
export const SEGMENT_CHOSEN =
	"rounded-b-none border-b-2 border-ink-body hover:bg-wash-hover active:bg-wash-press";
export const SEGMENT_IDLE =
	"rounded-b-none border-b-2 border-transparent hover:bg-wash-hover active:bg-wash-press";

export const WORD_ACT = `rounded-control px-gap min-h-target ${ANSWER}`;

export const OPTION_ROW = "px-pad min-h-row";
export const OPTION_STACK = "flex flex-col";
export const OPTION_LAYOUT = "flex items-center";
export const OPTION_BLOCKED = "text-ink-disabled";

export const HAIRLINE = "border-edge";
