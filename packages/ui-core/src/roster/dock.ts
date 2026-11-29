import type { Datum } from "../read.ts";
import type { Peaks } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";

export const dockEntry: RosterEntry = {
	states: ["rest", "error"],
};

export interface Track {
	src: string;
	title: string;
	line?: string;
	image?: Datum<string>;
	duration?: number;
	peaks?: Peaks;
	key?: string;
}

export const DOCK = "bg-surface border-t border-edge px-page";
export const DOCK_BAR = "gap-gap py-gap";
export const DOCK_TEXT = "gap-0";
export const DOCK_TIME =
	"min-w-figures tabular-nums text-code leading-code font-normal font-mono text-ink-meta";
export const DOCK_VOLUME = "w-measure-short";
export const DOCK_PROGRESS = "h-hairline bg-toggle-on";
