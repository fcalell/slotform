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

export const FORM_CARD = "w-full max-w-sheet";

export const FORM_FIELDS = "gap-y-gap py-gap";

export const FORM_FOOT = "border-t border-edge p-pad";
export const FORM_FOOT_STUCK = "sticky bottom-0 bg-raised rounded-b-sheet";
