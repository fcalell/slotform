import type { ContentTone, RosterEntry } from "./shared.ts";
import { IMAGE_FAILED_INK, PRESS, toneOf } from "./shared.ts";

export const imageEntry: RosterEntry = {
	states: [...PRESS, "loading", "error"],
};

export const IMAGE_CAP_LINES = 20;

export function imageContentTone(): ContentTone {
	return toneOf(IMAGE_FAILED_INK);
}
