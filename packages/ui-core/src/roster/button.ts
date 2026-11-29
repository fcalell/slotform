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
	states: [...PRESS, "disabled", "pending"],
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
