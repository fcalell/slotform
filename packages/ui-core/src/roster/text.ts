import { cva } from "class-variance-authority";
import type { RosterEntry, TEXT } from "./shared.ts";
import { matrix } from "./shared.ts";

export const textEntry: RosterEntry = {
	states: ["rest"],
};

export type TextRole = Extract<
	keyof (typeof TEXT)["variants"]["role"],
	"body" | "meta"
>;

const TEXT_STRONG = matrix({
	base: "",
	variants: {
		role: {
			display: "",
			figure: "",
			title: "",
			heading: "",
			body: "font-medium",
			meta: "font-medium",
			caption: "font-medium",
			code: "font-medium",
		},
	},
});
export const textStrong = cva(TEXT_STRONG.base, TEXT_STRONG);

const LINE_BOX = matrix({
	base: "",
	variants: {
		role: {
			body: "text-old-body leading-old-body",
			meta: "text-meta leading-meta",
			title: "text-old-title leading-old-title",
			heading: "text-old-heading leading-old-heading",
			code: "text-code leading-code",
			figure: "text-figure leading-figure",
			display: "text-display leading-display",
		},
	},
	defaultVariants: { role: "body" },
});
export const lineBox = cva(LINE_BOX.base, LINE_BOX);
