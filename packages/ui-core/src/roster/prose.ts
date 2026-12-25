import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { matrix } from "./shared.ts";

export const proseEntry: RosterEntry = {
	states: ["rest", "loading"],
};

const PROSE_MARKER = matrix({
	base: "min-w-icon text-old-body leading-old-body font-normal text-ink-meta",
	variants: {
		list: {
			bullet: "",
			ordered: "tabular-nums",
		},
	},
	defaultVariants: { list: "bullet" },
});
export const proseMarker = cva(PROSE_MARKER.base, PROSE_MARKER);

export const PROSE = "gap-section max-w-measure text-old-body leading-old-body";
export const PROSE_PART = "gap-gap";
export const PROSE_BLOCKS = "gap-stack";
export const PROSE_LIST = "gap-gap";
export const PROSE_ITEM = "gap-gap";

export const PROSE_QUOTE = "gap-stack border-l border-edge-strong pl-pad";
export const PROSE_RULE = "border-t border-edge";
export const PROSE_EMPHASIS = "italic";
export const PROSE_STRIKE = "line-through";

export const PROSE_CODESPAN =
	"rounded-chip bg-fill-neutral px-gap text-code leading-code font-normal font-mono";
