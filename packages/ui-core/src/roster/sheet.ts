import type { RosterEntry } from "./shared.ts";

export const sheetEntry: RosterEntry = {
	props: [
		"open",
		"onClose",
		"title",
		"description",
		"back",
		"submit",
		"read",
		"empty",
		"form",
		"children",
	],
	draws: [
		"BLOCK_IN",
		"SHEET",
		"SHEET_DESKTOP",
		"SHEET_CENTERED",
		"SHEET_HEAD",
		"SHEET_HEAD_ROW",
		"SHEET_PARTS",
		"SHEET_PARTS_END",
		"SHEET_FOOT",
		"SHEET_DOCKED_HEAD",
		"SHEET_DOCKED_BODY",
		"SHEET_DOCKED_FOOT",
		"SHEET_DOCKED_FLOOR",
		"THREAD_COLUMN",
		"SCRIM",
		"LAYER_CARD",
		"LAYER_SHEET_BOTTOM",
		"LAYER_SCRIM",
		"TEXT.role.heading",
		"TEXT.role.body",
		"TEXT_STRONG.role.body",
		"TEXT.role.meta",
		"FIELD_ERROR_LINE",
		"ICON_BUTTON.fit.body",
		"BUTTON.act.primary",
		"BUTTON_LABEL.act.primary",
		"PAINT.kind.control",
		"FLOW_IN",
	],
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
	motion: ["answer", "give", "layer", "block", "flow", "wait", "follow"],
	owns: {
		roles: ["heading", "body", "meta"],
		colors: [
			"skeleton",
			"scrim",
			"raised",
			"edge-raised",
			"edge",
			"ink-body",
			"ink-meta",
			"ink-error",
			"act-accent",
			"on-act-accent",
		],
		radii: ["sheet", "control"],
		spacing: ["gap", "pad", "stack", "section", "page"],
		sizes: ["sheet", "dialog", "measure", "control", "row"],
		elevation: ["modal"],
	},
};

export const SHEET =
	"bg-raised border-t border-edge-raised rounded-t-sheet shadow-modal";
export const SHEET_DESKTOP =
	"w-sheet bg-raised border border-edge-raised rounded-sheet shadow-modal";
export const SHEET_CENTERED =
	"gap-stack w-dialog p-pad bg-raised border border-edge-raised rounded-sheet shadow-modal";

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
	"transition-transform duration-base ease-out data-starting-style:translate-y-full data-ending-style:translate-y-full data-ending-style:ease-in";
