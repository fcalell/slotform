import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { matrix } from "./shared.ts";

export const stagesEntry: RosterEntry = {
	states: ["rest", "loading"],
};

export type StepState = "done" | "current" | "later";

export type Stage =
	| {
			/** The stage's name, a short phrase that wraps. */
			label: string;
			/** Where the rail stands at this stage: "done" or "current". */
			state: Exclude<StepState, "later">;
			/** The ISO moment the stage was reached or began; drawn under its label. */
			at?: string;
	  }
	| {
			/** The stage's name, a short phrase that wraps. */
			label: string;
			/** "later" for a stage still to come. */
			state: "later";
			/** A later stage has no moment to give. */
			at?: never;
	  };

export interface StageEnd {
	/** The terminal row's text, a short phrase that wraps. */
	label: string;
	/** A sentence under the label saying why the rail ended; empty or absent, the row draws its label alone. */
	reason?: string;
}

const STAGE = matrix({
	base: "",
	variants: {
		state: {
			done: "text-old-body leading-old-body font-normal text-ink-body",
			current: "text-old-body leading-old-body font-medium text-ink-body",
			later: "text-meta leading-meta font-normal text-ink-meta",
			ended: "text-old-body leading-old-body font-medium text-ink-body",
		},
	},
});
export const stage = cva(STAGE.base, STAGE);

const STAGE_MARK = matrix({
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
export const stageMark = cva(STAGE_MARK.base, STAGE_MARK);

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
export const stageRail = cva(STAGE_RAIL.base, STAGE_RAIL);

export const STAGE_ROW = "gap-gap py-gap";
export const STAGE_WORDS =
	"pb-gap min-h-[calc(var(--spacing-line-body)+var(--leading-meta)+var(--spacing-gap))]";
export const STAGE_CHECK = "text-canvas";
export const STAGE_CROSS = "text-danger";
