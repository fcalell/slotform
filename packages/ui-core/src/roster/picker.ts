import type { PxWidth } from "../tokens.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, build, GIVE, matrix, PRESS, text } from "./shared.ts";

export const pickerEntry: RosterEntry = {
	props: [
		"label",
		"description",
		"optional",
		"error",
		"placeholder",
		"options",
		"items",
		"option",
		"value",
		"onChange",
		"fit",
		"headed",
		"act",
		"children",
	],
	draws: [
		"FIELD_ALONE",
		"FIELD_ALONE_LINE",
		"FIELD_ALONE_ROW",
		"FIELD_ALONE_ROW_AREA",
		"FIELD_ALONE_LINE_AREA",
		"FIELD_ALONE_UNDER",
		"DEFINITION_NAME",
		"FIELD_OPTIONAL",
		"FIELD_ERROR_LINE",
		"FIELD_QUIET",
		"PICKER",
		"HAIRLINE",
		"ROW_LEADING",
		"AVATAR",
		"AVATAR_LABEL",
		"WORD_ACT",
		"PICKER_VALUE",
		"ICON.fit.meta",
		"CHIP",
		"CHIP_DOT",
		"CHIP_LABEL",
		"FIELD.trailing.none",
		"FIELD.state.rest",
		"FIELD.state.error",
		"FIELD_VALUE.kind.text",
		"FIELD_VALUE.kind.search",
		"FIELD_PLACEHOLDER",
		"FIELD_GLYPH",
		"CHIPS_RUN",
		"CHIPS_TRIGGER",
		"ICON.fit.control",
		"PICKER_EMPTY",
		"POPOVER",
		"LAYER_POPOVER",
		"PICKER_POPOVER",
		"ROW.state.rest",
		"ROW.state.highlighted",
		"ROW.state.pressed",
		"OPTION_ROW",
		"TEXT.role.body",
		"TEXT.role.meta",
		"ICON.fit.body",
		"BUTTON.act.quiet",
		"BUTTON_LABEL.act.quiet",
		"PAINT.kind.control",
		"CHEVRON",
		"BLOCK_IN",
		"OPTION_LIST",
		"OPTION_GROUP_LABEL",
		"TEXT_STRONG.role.meta",
		"OPTION_LINE",
		"LINE_BOX.role.body",
		"LINE_BOX.role.meta",
		"CHECKBOX",
		"CHECKBOX_MARK",
		"OPTION_RADIO",
		"OPTION_RADIO_DOT",
		"ROW_TITLE_LINE",
		"ROW_META_LINE",
		"CHIP.family.neutral",
		"CHIP_LABEL.family.neutral",
		"OPTION_CHILDREN",
		"OPTION_INDENT",
		"PAINT.kind.glyphs",
		"SCRAMBLE",
		"FLOW_IN",
		"SEGMENTED_CONTROL",
		"SEGMENT",
		"SEGMENT_GROUND",
		"SEGMENT_TRACK",
		"SEGMENT_CHOSEN",
		"SEGMENT_IDLE",
		"SEGMENT_LABEL",
	],
	states: [...PRESS, "loading", "selected", "disabled", "error"],
	motion: ["answer", "give", "toggle", "layer", "block", "flow", "wait"],
	owns: {
		roles: ["body", "meta", "caption"],
		colors: [
			"skeleton",
			"ink-body",
			"ink-meta",
			"ink-mark",
			"ink-disabled",
			"surface",
			"edge",
			"edge-hover",
			"edge-error",
			"edge-strong",
			"fill-disabled",
			"raised",
			"avatar-",
			"chip-",
			"edge-raised",
			"wash-hover",
			"wash-press",
			"wash-selected",
			"wash-selected-hover",
			"group",
			"toggle-on",
			"on-accent",
			"ring",
		],
		radii: ["full", "control", "popover", "row", "card", "chip"],
		spacing: ["gap", "pad"],
		sizes: [
			"icon-meta",
			"target",
			"row",
			"popover",
			"line-body",
			"hairline",
			"measure-short",
			"icon",
			"icon-control",
			"dot",
		],
		elevation: ["float"],
	},
};

export interface ChoiceSegment<V extends string = string> {
	value: V;
	label: string;
	href?: never;
}

const RADIO_DOT =
	"transition-[scale] duration-fast ease-out data-starting-style:scale-0 data-ending-style:scale-0 data-ending-style:duration-instant";

export const OPTION_RADIO = matrix({
	base: `size-icon-control rounded-full border ${ANSWER}`,
	variants: {
		state: {
			unchecked: "border-edge",
			checked: "border-toggle-on",
		},
	},
	defaultVariants: { state: "unchecked" },
});

export const SEGMENT = matrix({
	base: `rounded-control min-h-control px-pad ${ANSWER} ${GIVE}`,
	variants: {
		state: {
			idle: "text-ink-meta",
			selected: "text-ink-body",
		},
	},
	defaultVariants: { state: "idle" },
});

export const SEGMENT_LABEL = matrix({
	base: `text-body leading-body ${ANSWER}`,
	variants: {
		state: {
			idle: "text-ink-meta font-normal",
			selected: "text-ink-body font-medium",
		},
	},
	defaultVariants: { state: "idle" },
});

export const PICKER = matrix({
	base: "",
	variants: {
		fit: {
			field: "",
			bar: "gap-gap text-ink-meta",
			row: "gap-gap text-ink-meta",
			pill: "gap-gap text-ink-mark",
		},
	},
	defaultVariants: { fit: "field" },
});

export const optionRadio = build(OPTION_RADIO);
export const segment = build(SEGMENT);
export const segmentLabel = build(SEGMENT_LABEL);
export const picker = build(PICKER);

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
export const SEGMENT_GROUND = "rounded-control bg-wash-selected min-h-control";

export type PickerFit = keyof (typeof PICKER)["variants"]["fit"];
