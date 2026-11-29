import type { ChipMark } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";

export const toolbarEntry: RosterEntry = {
	props: ["tabs", "search", "filters", "chips", "children"],
	draws: [
		"TOOLBAR",
		"TOOLBAR_TABS",
		"TOOLBAR_ROW",
		"TOOLBAR_LINE",
		"TOOLBAR_SEARCH",
		"TOOLBAR_CHIPS",
		"TOOLBAR_FILTERS",
		"TOOLBAR_FILTERS_POPOVER",
		"POPOVER",
		"LAYER_POPOVER",
	],
	states: ["rest"],
	motion: ["block", "layer"],
	owns: {
		colors: ["edge", "raised", "edge-raised"],
		radii: ["popover"],
		spacing: ["gap", "stack"],
		sizes: ["column"],
		elevation: ["float"],
	},
};

export interface ToolbarSearch {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
}

export interface ToolbarChip extends ChipMark {
	onRemove: () => void;
}

export const TOOLBAR = "gap-gap border-b border-edge";
export const TOOLBAR_ROW = "gap-gap";
export const TOOLBAR_LINE =
	"py-gap min-h-[calc(var(--spacing-control)+2*var(--spacing-gap))]";
export const TOOLBAR_TABS = "min-w-0 touch:w-full";
export const TOOLBAR_SEARCH =
	"grow min-w-0 basis-[min(100%,var(--container-measure-short))] max-w-column touch:max-w-none";
export const TOOLBAR_CHIPS = "gap-gap";
export const TOOLBAR_FILTERS = "gap-stack";
export const TOOLBAR_FILTERS_POPOVER = "w-column p-gap";
