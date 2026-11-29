import type { RosterEntry } from "./shared.ts";
import { ANSWER } from "./shared.ts";

export const actionBarEntry: RosterEntry = {
	states: ["rest", "disabled", "pending", "error"],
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

export const ACTION_BAR = "gap-gap";

export const ACTION_BAR_ACTS = "gap-gap";
