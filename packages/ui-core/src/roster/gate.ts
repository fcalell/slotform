import type { RosterEntry } from "./shared.ts";
import { build, matrix } from "./shared.ts";

export const gateEntry: RosterEntry = {
	props: ["title", "description", "step", "banner", "acts", "form", "children"],
	draws: [
		"BLOCK_IN",
		"GATE",
		"GATE_COLUMN",
		"GATE_STEP",
		"GATE_LOCKUP",
		"GATE_LOCKUP_ROW",
		"GATE_LOGO",
		"STEP_COUNT",
		"STEP_COUNT_SEGMENTS",
		"STEP_COUNT_SEGMENT",
		"TEXT.role.title",
		"TEXT.role.meta",
		"TEXT.role.body",
		"TEXT_STRONG.role.body",
		"BUTTON.act.primary",
		"BUTTON.fit.body",
		"BUTTON_LABEL.act.primary",
	],
	states: ["rest"],
	motion: ["answer", "give", "block"],
	owns: {
		roles: ["title", "meta", "body"],
		colors: [
			"ink-body",
			"ink-meta",
			"surface",
			"fill-neutral",
			"act-accent",
			"on-act-accent",
		],
		radii: ["full", "control"],
		spacing: ["page", "section", "stack", "gap", "pad"],
		sizes: ["auth", "line-body", "empty", "control", "icon-control"],
	},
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
