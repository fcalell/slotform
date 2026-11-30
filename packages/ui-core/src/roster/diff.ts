import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { matrix } from "./shared.ts";

export const diffEntry: RosterEntry = {
	states: ["rest", "loading", "empty", "error"],
};

export interface DiffLine {
	/** Whether the line is unchanged, added or removed. */
	kind: "context" | "added" | "removed";
	/** The line's code, without its newline; wraps under itself. */
	text: string;
	/** The line's number in the old text; absent for an added line. */
	before?: number;
	/** The line's number in the new text; absent for a removed line. */
	after?: number;
}

export const DIFF_MARKS: Readonly<Record<DiffLine["kind"], string>> = {
	context: " ",
	added: "+",
	removed: "−",
};

export interface Hunk {
	/** The hunk's header in git's form (`@@ -12,7 +12,9 @@ export function total`); only the function after the ranges is drawn. */
	header?: string;
	/** The hunk's lines in order. */
	lines: DiffLine[];
}

const PROSE_DIFF_RUN = matrix({
	base: "",
	variants: {
		kind: {
			added: "bg-ok-soft underline decoration-dotted decoration-ok",
			removed: "bg-danger-soft line-through",
		},
	},
});
export const proseDiffRun = cva(PROSE_DIFF_RUN.base, PROSE_DIFF_RUN);

const DIFF_LINE = matrix({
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
export const diffLine = cva(DIFF_LINE.base, DIFF_LINE);

export const DIFF_HUNK = "py-gap";
export const DIFF_HANG = "pl-pad";
export const DIFF_GUTTER = "min-w-figures pl-gap tabular-nums text-ink-meta";
export const DIFF_MARK = "px-gap text-ink-meta";
export const DIFF_CODE = "pr-gap";
export const PROSE_DIFF_BODY = "p-pad";
export const PROSE_DIFF_TEXT = "max-w-measure";
