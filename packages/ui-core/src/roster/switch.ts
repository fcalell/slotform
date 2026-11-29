import type { RosterEntry } from "./shared.ts";
import { ANSWER, build, matrix, PRESS } from "./shared.ts";

export const switchEntry: RosterEntry = {
	props: ["label", "description", "optional", "error", "checked", "onChange"],
	draws: [
		"FIELD_ALONE",
		"FIELD_ALONE_LINE",
		"DEFINITION_NAME",
		"FIELD_OPTIONAL",
		"FIELD_ERROR_LINE",
		"SWITCH",
		"SWITCH_THUMB",
		"PAINT.kind.control",
	],
	states: [...PRESS, "disabled", "selected"],
	motion: ["answer", "toggle", "wait"],
	owns: {
		colors: [
			"skeleton",
			"switch-",
			"toggle-",
			"fill-disabled",
			"ink-disabled",
			"ring",
		],
		radii: ["full"],
		sizes: ["icon-control", "icon-meta", "target"],
	},
};

const TOGGLE_THUMB = "transition-transform duration-fast ease-in-out";

export const SWITCH = matrix({
	base: `p-[calc((var(--spacing-icon-control)-var(--spacing-icon-meta))/2)] w-[calc(var(--spacing-icon-meta)+var(--spacing-icon-control))] h-icon-control rounded-full ${ANSWER}`,
	variants: { state: { off: "bg-switch-off", on: "bg-toggle-on" } },
	defaultVariants: { state: "off" },
});

export const SWITCH_THUMB = matrix({
	base: `size-icon-meta rounded-full bg-switch-thumb ${TOGGLE_THUMB}`,
	variants: { state: { off: "", on: "translate-x-full" } },
	defaultVariants: { state: "off" },
});

export const switchTrack = build(SWITCH);
export const switchThumb = build(SWITCH_THUMB);
