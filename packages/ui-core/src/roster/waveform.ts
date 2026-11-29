import type { RosterEntry } from "./shared.ts";
import { PRESS } from "./shared.ts";

export const waveformEntry: RosterEntry = {
	states: [...PRESS],
};

export const WAVEFORM_RECORD =
	"h-[calc(2*var(--spacing-control))] rounded-control";

export const WAVEFORM_BAR = "h-control rounded-control";
