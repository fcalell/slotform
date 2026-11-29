import type { RosterEntry } from "./shared.ts";
import { build, matrix } from "./shared.ts";

export const gateEntry: RosterEntry = {
	states: ["rest"],
};

const FILL_FADE = "transition-[background-color] duration-base ease-out";

export const STEP_COUNT_SEGMENT = matrix({
	base: `h-gap rounded-chip ${FILL_FADE}`,
	variants: {
		state: {
			done: "bg-ink-meta",
			current: "bg-ink-meta",
			later: "bg-fill-neutral",
		},
	},
	defaultVariants: { state: "later" },
});

export const stepCountSegment = build(STEP_COUNT_SEGMENT);

export const STEP_COUNT = "gap-gap";
export const STEP_COUNT_SEGMENTS = "gap-gap";

export const GATE = "bg-surface p-page";
export const GATE_COLUMN = "w-full max-w-auth";

export const GATE_LOCKUP_ROW = "gap-gap";
export const GATE_LOGO =
	"h-[calc(2*var(--spacing-line-body))] w-auto max-w-full";
