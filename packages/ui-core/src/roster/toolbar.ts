import type { ChipMark } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";

export const toolbarEntry: RosterEntry = {
	states: ["rest"],
};

export interface ToolbarSearch {
	/** The typed text. */
	value: string;
	/** Hears every keystroke's value. */
	onChange: (value: string) => void;
	/** The hint drawn while the value is empty (a short phrase; truncates). */
	placeholder?: string;
}

export interface ToolbarChip extends ChipMark {
	/** Removes the applied filter. */
	onRemove: () => void;
}

export const TOOLBAR_ROW = "gap-gap";
export const TOOLBAR_LINE =
	"py-gap min-h-[calc(var(--spacing-control)+2*var(--spacing-gap))]";
export const TOOLBAR_TABS = "min-w-0 touch:w-full";
export const TOOLBAR_SEARCH =
	"grow min-w-0 basis-[min(100%,var(--container-measure-short))] max-w-column touch:max-w-none";
export const TOOLBAR_CHIPS = "gap-gap";
export const TOOLBAR_FILTERS = "gap-stack";
export const TOOLBAR_FILTERS_POPOVER = "w-column p-gap";
