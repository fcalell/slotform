import type { RosterEntry } from "./shared.ts";
import { build, matrix } from "./shared.ts";

export const diffEntry: RosterEntry = {
	props: ["label", "hunks", "before", "after", "by"],
	draws: [
		"CARD",
		"DIFF_CODE",
		"DIFF_GUTTER",
		"DIFF_HANG",
		"DIFF_HUNK",
		"DIFF_LINE",
		"DIFF_MARK",
		"PAINT.kind.glyphs",
		"SCRAMBLE",
		"PROSE_DIFF_BODY",
		"PROSE_DIFF_RUN",
		"PROSE_DIFF_TEXT",
		"TEXT.role.body",
	],
	states: ["rest", "loading", "empty", "error"],
	motion: ["wait"],
	owns: {
		roles: ["code", "body"],
		colors: [
			"edge",
			"surface",
			"group",
			"ink-meta",
			"ink-body",
			"danger-soft",
			"ok-soft",
			"ok",
			"skeleton",
		],
		radii: ["card", "chip"],
		spacing: ["gap", "pad"],
		sizes: ["figures", "measure"],
	},
};

export interface DiffLine {
	kind: "context" | "added" | "removed";
	text: string;
	before?: number;
	after?: number;
}

export const DIFF_MARKS: Readonly<Record<DiffLine["kind"], string>> = {
	context: " ",
	added: "+",
	removed: "−",
};

export interface Hunk {
	header?: string;
	lines: DiffLine[];
}

export const PROSE_DIFF_RUN = matrix({
	base: "",
	variants: {
		kind: {
			added: "bg-ok-soft underline decoration-dotted decoration-ok",
			removed: "bg-danger-soft line-through",
		},
	},
});

export const DIFF_LINE = matrix({
	base: "text-code leading-code font-normal font-mono",
	variants: {
		kind: {
			context: "text-ink-body",
			added: "text-ink-body bg-ok-soft",
			removed: "text-ink-body bg-danger-soft",
			elided: "bg-group text-ink-meta",
		},
	},
	defaultVariants: { kind: "context" },
});

export const proseDiffRun = build(PROSE_DIFF_RUN);
export const diffLine = build(DIFF_LINE);

export const DIFF_HUNK = "py-gap";
export const DIFF_HANG = "pl-pad";
export const DIFF_GUTTER = "min-w-figures pl-gap tabular-nums text-ink-meta";
export const DIFF_MARK = "px-gap text-ink-meta";
export const DIFF_CODE = "pr-gap";
export const PROSE_DIFF_BODY = "p-pad";
export const PROSE_DIFF_TEXT = "max-w-measure";
