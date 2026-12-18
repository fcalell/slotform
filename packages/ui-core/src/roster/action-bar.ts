import type { RosterEntry } from "./shared.ts";
import { ANSWER } from "./shared.ts";

export const actionBarEntry: RosterEntry = {
	states: ["rest", "disabled", "pending", "error"],
};

export interface ChosenCount {
	/** The rows chosen. */
	count: number;
	/** Which rows are chosen, as the acts apply them: the ticked ids, or a query with its exceptions over a paginated read. Every act in the bar is bound to it, so a confirmation open while it changes, at any count (a row swapped for another), is withdrawn and the changed rows are reviewed afresh. */
	members: unknown;
	/** The rows that can be chosen. */
	of: number;
	/** What the rows are called in the sentence (a plural word, "items"): "2 of 4 items chosen". */
	noun?: string;
	/** Adds the acts beside the count that choose every row (`true`) or clear them (`false`). */
	onAll?: (all: boolean) => void;
}

export const ACTION_BAR_CHOSEN = "gap-gap";
export const ACTION_BAR_CHOSEN_COLUMN =
	"w-full self-start max-w-[var(--foot-column,var(--container-reading))]";
export const ACTION_BAR_ALL = `rounded-control px-gap min-h-target ${ANSWER}`;

export const ACTION_BAR = "gap-gap";

export const ACTION_BAR_ACTS = "gap-gap";
