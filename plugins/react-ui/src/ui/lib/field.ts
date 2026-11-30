import type { Run, Runs } from "@slotform/ui-core/descriptors";
import { createContext } from "react";

export interface LabelFit {
	/** The id of the element that names the control. */
	labelledBy?: string;
}

/** What every control takes as a field: its name, and what a field draws around it. */
export interface Fielded {
	/** What it holds, the control's name (a short phrase; wraps). */
	label: string;
	/** Under the control placed alone (a sentence; wraps). */
	description?: string;
	/** The value may be left empty: the word `optional` stands under the label. */
	optional?: boolean;
	/** The message that takes the description's place, the control drawn in error (a sentence; wraps): words, or runs of one sentence, so a machine name in it is a `{ code }` run boxed in the mono (`["No project at ", { code: "apps/billing" }, "."]`). */
	error?: Run | Runs;
}

/** The keys a `FormField` supplies to the control it draws. */
export type FieldedKey = keyof Fielded;

export const GroupName = createContext<{ labelledBy: string } | undefined>(
	undefined,
);

export interface InlineFit {
	/** The control's accessible name (a short phrase). */
	label: string;
	/** Focuses the control as it mounts. */
	focus?: boolean;
}
