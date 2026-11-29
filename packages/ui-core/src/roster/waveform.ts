import type { RosterEntry } from "./shared.ts";
import { PRESS } from "./shared.ts";

export const waveformEntry: RosterEntry = {
	props: ["label", "peaks", "duration", "at", "onSeek", "fit"],
	draws: ["WAVEFORM_BAR", "WAVEFORM_RECORD"],
	states: [...PRESS],
	motion: ["follow"],
	owns: {
		colors: ["toggle-", "edge-strong", "ink-body", "ring"],
		radii: ["control"],
		sizes: ["control"],
	},
};

export const WAVEFORM_RECORD =
	"h-[calc(2*var(--spacing-control))] rounded-control";
