import { cva } from "class-variance-authority";
import {
	ANSWER,
	GIVE,
	matrix,
	NAME_GROUND,
	PRESS,
	type RosterEntry,
} from "./shared.ts";

export const buttonEntry: RosterEntry = {
	states: [...PRESS, "disabled", "pending"],
};

export const TOOLTIP = `${NAME_GROUND} max-w-measure-short`;
export const TOOLTIP_CUT = `${NAME_GROUND} max-w-measure`;

const BUTTON = matrix({
	base: `gap-gap rounded-control px-pad ${ANSWER}`,
	variants: {
		act: {
			primary: "forced-color-adjust-none bg-act-accent text-on-act-accent",
			danger: "forced-color-adjust-none bg-act-danger text-on-act-danger",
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
export const button = cva(BUTTON.base, BUTTON);

const ICON_BUTTON = matrix({
	base: `rounded-control text-ink-meta ${ANSWER} ${GIVE}`,
	variants: {
		fit: {
			body: "size-control",
			field: "size-control -my-hairline",
		},
	},
	defaultVariants: { fit: "body" },
});
export const iconButton = cva(ICON_BUTTON.base, ICON_BUTTON);

export type ButtonAct = keyof (typeof BUTTON)["variants"]["act"];
export type ButtonFit = keyof (typeof BUTTON)["variants"]["fit"];
export type IconButtonFit = keyof (typeof ICON_BUTTON)["variants"]["fit"];
export const LAYER_TOOLTIP =
	"transition-opacity duration-fast ease-out data-starting-style:opacity-0 data-instant:transition-none";

const LINK = matrix({
	base: `font-medium text-accent-ink ${ANSWER}`,
	variants: {
		fit: {
			inline: "underline",
			standalone: "no-underline",
		},
	},
	defaultVariants: { fit: "inline" },
});
export const link = cva(LINK.base, LINK);

export const LINK_TARGET = "min-h-target";

export const ICON_BUTTON_DESTRUCTIVE = "text-danger";

export const ICON_BUTTON_PRIMARY = "bg-act-accent text-on-act-accent";
