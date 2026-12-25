import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { matrix } from "./shared.ts";

export const gateEntry: RosterEntry = {
	states: ["rest"],
};

const FILL_FADE = "transition-[background-color] duration-base ease-out";

const STEP_COUNT_SEGMENT = matrix({
	base: `h-gap rounded-chip ${FILL_FADE}`,
	variants: {
		state: {
			done: "bg-ink-meta",
			current: "bg-ink-meta",
			later: "bg-fill-neutral forced-colors:bg-[GrayText]",
		},
	},
	defaultVariants: { state: "later" },
});
export const stepCountSegment = cva(
	STEP_COUNT_SEGMENT.base,
	STEP_COUNT_SEGMENT,
);

export const STEP_COUNT = "gap-gap";
export const STEP_COUNT_SEGMENTS = "gap-gap";

export const GATE = "bg-old-surface p-page";
export const GATE_COLUMN = "w-full max-w-auth";

export const GATE_LOCKUP_ROW = "gap-gap";
export const GATE_LOGO =
	"h-[calc(2*var(--spacing-line-body))] w-auto max-w-full";

export const GATE_STEP = "gap-stack";

export const GATE_LOCKUP =
	"size-[calc(var(--spacing-line-body)+var(--spacing-badge))]";
