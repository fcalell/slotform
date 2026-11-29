import {
	ANSWER,
	BUTTON_LABEL,
	type ContentTone,
	GIVE,
	matrix,
	NAME_GROUND,
	PRESS,
	type RosterEntry,
	toneOf,
} from "./shared.ts";

export const buttonEntry: RosterEntry = {
	props: [
		"act",
		"fit",
		"icon",
		"label",
		"count",
		"wait",
		"onAct",
		"confirm",
		"done",
		"to",
		"sheet",
		"blocked",
		"href",
		"glyph",
	],
	draws: [
		"BUTTON",
		"BUTTON_LABEL",
		"ICON.fit.control",
		"COUNT_LABEL",
		"ICON_BUTTON",
		"LINK",
		"LINK_TARGET",
		"TOOLTIP",
		"LAYER_TOOLTIP",
		"PAINT.kind.control",
		"FLOW_IN",
		"SWAP_IN",
		"SWAP_OUT",
	],
	states: [...PRESS, "disabled", "pending"],
	motion: ["answer", "give", "layer", "flow", "value", "wait"],
	owns: {
		roles: ["body", "meta", "caption"],
		colors: [
			"skeleton",
			"act-",
			"on-act-",
			"accent-ink",
			"edge",
			"ink-body",
			"ink-meta",
			"danger",
			"wash-hover",
			"wash-press",
			"fill-disabled",
			"ink-disabled",
			"ring",
			"raised",
			"edge-raised",
		],
		radii: ["control"],
		spacing: ["gap", "pad"],
		elevation: ["float"],
		sizes: ["control", "icon-control", "target", "hairline", "measure-short"],
	},
};

export const TOOLTIP = `${NAME_GROUND} max-w-measure-short`;
export const TOOLTIP_CUT = `${NAME_GROUND} max-w-measure`;

export const BUTTON = matrix({
	base: `gap-gap rounded-control px-pad ${ANSWER}`,
	variants: {
		act: {
			primary: "bg-act-accent text-on-act-accent",
			danger: "bg-act-danger text-on-act-danger",
			secondary: "border border-edge text-ink-body",
			destructive: "border border-edge text-danger",
			quiet: "text-ink-meta",
		},
		fit: {
			body: `min-h-control ${GIVE}`,
			field: "min-h-control w-full",
		},
	},
	defaultVariants: { act: "primary", fit: "body" },
});

export const ICON_BUTTON = matrix({
	base: `rounded-control text-ink-meta ${ANSWER} ${GIVE}`,
	variants: {
		fit: {
			body: "size-control",
			field: "size-control -my-hairline",
		},
	},
	defaultVariants: { fit: "body" },
});

export type ButtonAct = keyof (typeof BUTTON)["variants"]["act"];
export type ButtonFit = keyof (typeof BUTTON)["variants"]["fit"];
export type IconButtonFit = keyof (typeof ICON_BUTTON)["variants"]["fit"];

export function buttonContentTone(act: ButtonAct): ContentTone {
	return toneOf(BUTTON_LABEL.variants.act[act]);
}

export const LAYER_TOOLTIP =
	"transition-opacity duration-fast ease-out data-starting-style:opacity-0 data-instant:transition-none";
