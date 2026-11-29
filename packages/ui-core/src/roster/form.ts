import type { RosterEntry } from "./shared.ts";
import { SUBGRID } from "./shared.ts";

export const formEntry: RosterEntry = {
	states: [
		"rest",
		"loading",
		"empty",
		"error",
		"busy",
		"stale",
		"paused",
		"disabled",
		"pending",
	],
};

export const FORM_GROUP = `${SUBGRID} *:col-span-2`;

export const FORM_FOOT = "border-t border-edge p-pad";
export const FORM_FOOT_STUCK = "sticky bottom-0 bg-raised";

export const FORM_FIELD_SUMMARY_GLYPH = "text-ok";
