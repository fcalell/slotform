import { cva } from "class-variance-authority";
import type { ChipFamily } from "../tokens.ts";
import { ANSWER, GIVE, matrix } from "./shared.ts";

const CHIP = matrix({
	base: "rounded-chip border gap-gap text-ink-body",
	variants: {
		trailing: {
			none: "px-pad",
			remove: "pl-pad",
		},
		ground: {
			edge: "border-edge bg-old-surface",
			soft: "border-transparent bg-chip-neutral-soft",
		},
	},
	defaultVariants: { trailing: "none", ground: "edge" },
});
export const chip = cva(CHIP.base, CHIP);

const CHIP_DOT = matrix({
	base: "size-dot rounded-full shrink-0",
	variants: {
		family: {
			red: "bg-chip-red",
			amber: "bg-chip-amber",
			green: "bg-chip-green",
			teal: "bg-chip-teal",
			violet: "bg-chip-violet",
			pink: "bg-chip-pink",
		} satisfies Record<Exclude<ChipFamily, "neutral">, string>,
	},
});
export const chipDot = cva(CHIP_DOT.base, CHIP_DOT);

export const REMOVE_HIT = `inline-flex items-center justify-center rounded-full ${ANSWER} ${GIVE}`;

export const CHIP_LABEL =
	"max-w-measure-short text-caption leading-caption tracking-caption font-normal text-ink-body";
