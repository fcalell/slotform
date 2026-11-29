import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, matrix, PRESS } from "./shared.ts";

export const codeEntry: RosterEntry = {
	states: [...PRESS, "loading"],
};

const CODE_TEXT = matrix({
	base: "",
	variants: {
		act: {
			none: "p-pad",
			beside: "py-pad pl-pad",
		},
	},
	defaultVariants: { act: "none" },
});
export const codeText = cva(CODE_TEXT.base, CODE_TEXT);

export const CODE_HEAD = "gap-gap py-gap pl-pad pr-gap";
export const CODE_UNDER_HEAD = "border-t border-edge";
export const CODE_ACT = "pt-pad pl-gap pr-gap";
export const CODE_FOLD = `gap-gap min-h-target px-pad border-b border-edge text-ink-meta ${ANSWER}`;

export const CODE_NAME = "text-code leading-code font-normal font-mono";
