import type { Datum } from "../read.ts";
import type { Peaks } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";

export const dockEntry: RosterEntry = {
	props: [],
	draws: [
		"DOCK",
		"DOCK_BAR",
		"DOCK_TEXT",
		"DOCK_TIME",
		"DOCK_VOLUME",
		"DOCK_PROGRESS",
		"IMAGE.fit.mini",
		"TEXT.role.body",
		"TEXT_STRONG.role.body",
		"TEXT.role.meta",
		"ICON_BUTTON.fit.body",
		"ICON_BUTTON_PRIMARY",
		"ICON.fit.control",
		"ICON.fit.meta",
		"WAVEFORM_BAR",
		"SLIDER_TRACK",
		"SLIDER_FILL",
		"SLIDER_REST",
		"SLIDER_THUMB",
	],
	states: ["rest", "error"],
	motion: [],
	owns: {
		roles: ["body", "meta", "code"],
		colors: [
			"surface",
			"edge",
			"ink-body",
			"ink-meta",
			"danger",
			"toggle-",
			"act-accent",
			"on-act-accent",
			"skeleton",
			"group",
			"edge-strong",
			"ring",
		],
		radii: ["chip", "control", "full"],
		spacing: ["gap", "badge", "page"],
		sizes: [
			"control",
			"figures",
			"hairline",
			"icon-meta",
			"icon-control",
			"line-body",
			"measure-short",
		],
	},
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
