import type { RosterEntry } from "./shared.ts";
import { ANSWER } from "./shared.ts";

export const actionBarEntry: RosterEntry = {
	props: ["acts", "fit", "chosen", "pending"],
	draws: [
		"ACTION_BAR",
		"ACTION_BAR_ACTS",
		"ACTION_BAR_CHOSEN",
		"ACTION_BAR_CHOSEN_COLUMN",
		"ACTION_BAR_ALL",
		"BUTTON",
		"BUTTON_LABEL",
		"TEXT.role.meta",
		"FIELD_ERROR_LINE",
		"PENDING_BAR",
		"FLOW_IN",
	],
	states: ["rest", "disabled", "pending", "error"],
	motion: ["answer", "give", "flow", "wait"],
	owns: {
		roles: ["body", "meta"],
		colors: [
			"act-",
			"on-act-",
			"edge",
			"ink-body",
			"ink-meta",
			"ink-error",
			"danger",
			"wash-hover",
			"wash-press",
			"fill-disabled",
		],
		radii: ["control"],
		spacing: ["gap", "pad"],
		sizes: ["control", "target"],
	},
};

export interface ChosenCount {
	count: number;
	of: number;
	noun?: string;
	onAll?: (all: boolean) => void;
}

export const ACTION_BAR_CHOSEN = "gap-gap";
export const ACTION_BAR_CHOSEN_COLUMN =
	"w-full self-start max-w-[var(--foot-column,var(--container-reading))]";
export const ACTION_BAR_ALL = `rounded-control px-gap min-h-target ${ANSWER}`;

export type ActionBarFit = "end" | "full";
