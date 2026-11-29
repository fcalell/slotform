import { cva } from "class-variance-authority";
import { matrix } from "./shared.ts";

const STATUS_DOT = matrix({
	base: "size-dot rounded-full",
	variants: {
		tone: {
			active: "bg-accent-ink",
			waiting: "bg-ink-meta",
			done: "bg-ok",
			attention: "bg-chip-amber",
			failed: "bg-danger",
			idle: "border border-ink-meta",
		},
	},
});
export const statusDot = cva(STATUS_DOT.base, STATUS_DOT);

const STATE_CHIP = matrix({
	base: "rounded-chip px-pad border",
	variants: {
		tone: {
			active: "bg-accent-soft text-accent-ink border-accent-edge",
			waiting: "bg-neutral-soft text-ink-meta border-transparent",
			running: "bg-accent-soft text-accent-ink border-accent-edge",
			done: "bg-ok-soft text-ok border-ok-edge",
			attention: "bg-warn-soft text-warn border-warn-edge",
			failed: "bg-danger-soft text-danger border-danger-edge",
			idle: "bg-neutral-soft text-ink-meta border-transparent",
		},
	},
});
export const stateChip = cva(STATE_CHIP.base, STATE_CHIP);

const CHANGE_MARK = matrix({
	base: "size-icon",
	variants: {
		kind: {
			added: "text-ok",
			changed: "text-warn",
			removed: "text-danger",
			unchanged: "text-ink-meta",
			stale: "text-warn",
		},
	},
});
export const changeMark = cva(CHANGE_MARK.base, CHANGE_MARK);

export const STATUS = "gap-gap";

export const STATUS_SPINNER = "text-accent-ink";

export const STATUS_LABEL = "text-meta leading-meta font-normal text-ink-meta";

export const STATE_CHIP_LABEL =
	"max-w-measure-short text-caption leading-caption tracking-caption font-normal";
