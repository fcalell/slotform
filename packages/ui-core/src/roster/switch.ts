import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, matrix, PRESS } from "./shared.ts";

export const switchEntry: RosterEntry = {
	states: [...PRESS, "disabled", "selected"],
};

const TOGGLE_THUMB = "transition-transform duration-fast ease-in-out";

const SWITCH = matrix({
	base: `p-[calc((var(--spacing-icon-control)-var(--spacing-icon-meta))/2)] w-[calc(var(--spacing-icon-meta)+var(--spacing-icon-control))] h-icon-control rounded-full ${ANSWER}`,
	variants: { state: { off: "bg-switch-off", on: "bg-toggle-on" } },
	defaultVariants: { state: "off" },
});
export const switchTrack = cva(SWITCH.base, SWITCH);

const SWITCH_THUMB = matrix({
	base: `size-icon-meta rounded-full bg-switch-thumb ${TOGGLE_THUMB}`,
	variants: { state: { off: "", on: "translate-x-full" } },
	defaultVariants: { state: "off" },
});
export const switchThumb = cva(SWITCH_THUMB.base, SWITCH_THUMB);

const CHECK_MARK =
	"transition-[scale,opacity] duration-fast ease-out data-starting-style:scale-60 data-starting-style:opacity-0 data-ending-style:scale-60 data-ending-style:opacity-0 data-ending-style:duration-instant";

const CHECKBOX = matrix({
	base: `size-icon-control rounded-chip ${ANSWER}`,
	variants: {
		state: {
			unchecked: "border border-edge-strong bg-old-surface",
			checked: "bg-toggle-on",
			mixed: "bg-toggle-on",
		},
	},
	defaultVariants: { state: "unchecked" },
});
export const checkbox = cva(CHECKBOX.base, CHECKBOX);

export const CHECKBOX_MARK = `size-icon-meta text-on-accent ${CHECK_MARK}`;
