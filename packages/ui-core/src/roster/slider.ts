import type { RosterEntry } from "./shared.ts";
import { PRESS } from "./shared.ts";

export const sliderEntry: RosterEntry = {
	props: [
		"label",
		"description",
		"optional",
		"error",
		"value",
		"onChange",
		"onCommit",
		"min",
		"max",
		"step",
		"unit",
	],
	draws: [
		"FIELD_ALONE",
		"FIELD_ERROR_LINE",
		"SLIDER",
		"SLIDER_HEAD",
		"SLIDER_LABEL",
		"SLIDER_VALUE",
		"SLIDER_TRACK",
		"SLIDER_FILL",
		"SLIDER_REST",
		"SLIDER_THUMB",
		"PAINT.kind.control",
	],
	states: [...PRESS, "disabled"],
	motion: ["answer", "wait"],
	owns: {
		roles: ["body", "meta"],
		colors: [
			"skeleton",
			"ink-body",
			"ink-meta",
			"toggle-",
			"edge",
			"edge-strong",
			"surface",
			"wash-hover",
			"wash-press",
			"fill-disabled",
			"ink-disabled",
			"ring",
		],
		radii: ["full", "chip"],
		spacing: ["gap", "stack", "pad"],
		sizes: ["target", "hairline", "icon-meta", "measure-short"],
	},
};

export const SLIDER = "gap-gap";
export const SLIDER_HEAD = "gap-stack";
export const SLIDER_LABEL = "text-body leading-body font-normal text-ink-meta";
export const SLIDER_VALUE =
	"max-w-measure-short tabular-nums text-body leading-body font-normal text-ink-body";
