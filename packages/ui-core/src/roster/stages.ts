import type { ContentTone, RosterEntry } from "./shared.ts";
import { build, matrix, toneOf } from "./shared.ts";

export const stagesEntry: RosterEntry = {
	props: ["steps", "ended"],
	draws: [
		"BLOCK_IN",
		"ICON.fit.meta",
		"LINE_BOX.role.body",
		"LINE_BOX.role.meta",
		"STAGE",
		"STAGE_CHECK",
		"STAGE_CROSS",
		"STAGE_MARK",
		"STAGE_RAIL",
		"STAGE_ROW",
		"STAGE_WORDS",
		"TEXT.role.meta",
		"PAINT.kind.control",
		"PAINT.kind.glyphs",
		"SCRAMBLE",
		"FLOW_IN",
		"SWAP_IN",
		"SWAP_OUT",
	],
	states: ["rest", "loading"],
	motion: ["block", "flow", "value", "wait"],
	owns: {
		roles: ["body", "meta"],
		colors: [
			"ink-body",
			"ink-meta",
			"edge",
			"edge-strong",
			"accent-ink",
			"canvas",
			"danger",
			"skeleton",
		],
		radii: ["full", "chip"],
		spacing: ["gap"],
		sizes: ["icon-meta"],
	},
};

export type StepState = "done" | "current" | "later";

export type Stage =
	| { label: string; state: Exclude<StepState, "later">; at?: string }
	| { label: string; state: "later"; at?: never };

export interface StageEnd {
	label: string;
	reason?: string;
}

export const STAGE = matrix({
	base: "",
	variants: {
		state: {
			done: "text-body leading-body font-normal text-ink-body",
			current: "text-body leading-body font-medium text-ink-body",
			later: "text-meta leading-meta font-normal text-ink-meta",
			ended: "text-body leading-body font-medium text-ink-body",
		},
	},
});

export const STAGE_MARK = matrix({
	base: "size-icon-meta rounded-full",
	variants: {
		state: {
			done: "bg-ink-meta",
			current: "border-2 border-accent-ink",
			later: "border border-ink-meta",
		},
	},
	defaultVariants: { state: "later" },
});

export const STAGE_RAIL = matrix({
	base: "border-l",
	variants: {
		state: {
			done: "border-edge-strong",
			ahead: "border-edge",
		},
	},
	defaultVariants: { state: "ahead" },
});

export const stage = build(STAGE);
export const stageMark = build(STAGE_MARK);
export const stageRail = build(STAGE_RAIL);

export const STAGE_ROW = "gap-gap py-gap";
export const STAGE_WORDS =
	"pb-gap min-h-[calc(var(--spacing-line-body)+var(--leading-meta)+var(--spacing-gap))]";
export const STAGE_CHECK = "text-canvas";
export const STAGE_CROSS = "text-danger";

export function stageContentTone(glyph: "check" | "cross"): ContentTone {
	return toneOf(glyph === "check" ? STAGE_CHECK : STAGE_CROSS);
}
