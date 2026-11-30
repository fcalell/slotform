import type { RosterEntry } from "./shared.ts";

export const sheetEntry: RosterEntry = {
	states: [
		"rest",
		"disabled",
		"loading",
		"pending",
		"empty",
		"error",
		"busy",
		"stale",
		"paused",
	],
};

const RAISED = "bg-raised border-edge-raised shadow-modal";

export const SHEET = `${RAISED} border-t rounded-t-sheet`;
export const SHEET_DESKTOP = `w-sheet ${RAISED} border rounded-sheet`;
export const SHEET_CENTERED = `gap-stack w-dialog p-pad ${RAISED} border rounded-sheet`;

export const SHEET_HEAD = "gap-gap px-pad py-gap border-b border-edge";
export const SHEET_PARTS = "gap-section p-pad";
export const SHEET_HEAD_ROW = "gap-gap";

export const SHEET_PARTS_END = "pb-section";
export const SHEET_FOOT =
	"gap-gap px-pad py-pad border-t border-edge bg-raised";
export const SHEET_DOCKED_HEAD = "gap-gap";
export const SHEET_DOCKED_BODY = "gap-section pt-pad pb-section";
export const SHEET_DOCKED_FOOT = "gap-gap";
export const DOCKED_FLOOR_ROWS = 3;
export const DOCKED_LOG_FLOOR_ROWS = 2;
export const SHEET_DOCKED_FLOOR = "min-h-[calc(3*var(--spacing-row))]";

export const LAYER_SHEET_BOTTOM =
	"[transform:translateY(var(--drawer-swipe-movement-y))] transition-transform duration-base ease-out data-swiping:select-none data-starting-style:translate-y-full data-ending-style:translate-y-full data-ending-style:ease-in";

export const SCRIM = "bg-scrim";

export const LAYER_SCRIM =
	"transition-opacity duration-base ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:ease-in";
