import type { RosterEntry } from "./shared.ts";
import { ANSWER } from "./shared.ts";

export const actionBarEntry: RosterEntry = {
	states: ["rest", "disabled", "pending", "error"],
};

/** How the chosen members ended once an act over them settled, each by the name a sentence reads: changed, left untouched, or unknown (it may have changed; check it before acting again). */
export interface MemberReport {
	applied: readonly string[];
	untouched: readonly string[];
	unknown: readonly string[];
}

export interface ChosenCount {
	/** The rows chosen. */
	count: number;
	/** Which rows are chosen, as the acts apply them: the ticked ids, or a query with its exceptions over a paginated read. Every act in the bar is bound to it, so a confirmation open while it changes, at any count (a row swapped for another), is withdrawn and the changed rows are reviewed afresh. */
	members: unknown;
	/** The rows that can be chosen; none given until the server has counted them. */
	of?: number;
	/** What the rows are called in the sentence (a plural word, "items"): "2 of 4 items chosen". */
	noun?: string;
	/** Adds the acts beside the count that choose every row (`true`) or clear them (`false`). */
	onAll?: (all: boolean) => void;
	/** Reads how each member ended from what an act over them resolved with, by the names the bar's line reads: where any was left untouched or is unknown, the line names them and offers no Retry, so anything further is a new act over the members it names. */
	report?: (result: unknown) => MemberReport | undefined;
}

export const ACTION_BAR_CHOSEN = "gap-gap";
export const ACTION_BAR_CHOSEN_COLUMN =
	"w-full self-start max-w-[var(--foot-column,var(--container-reading))]";
export const ACTION_BAR_ALL = `rounded-control px-gap min-h-target ${ANSWER}`;

export const ACTION_BAR = "gap-gap";

export const ACTION_BAR_ACTS = "gap-gap";
