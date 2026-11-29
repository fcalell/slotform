import { cva } from "class-variance-authority";
import { matrix } from "./shared.ts";

const MENU = matrix({
	base: "",
	variants: {
		lines: {
			popover: "w-popover",
			sheet: "gap-gap p-gap",
		},
	},
	defaultVariants: { lines: "popover" },
});
export const menu = cva(MENU.base, MENU);

const MENU_GROUP = matrix({
	base: "",
	variants: {
		place: {
			first: "",
			after: "border-t border-edge pt-gap",
		},
	},
	defaultVariants: { place: "first" },
});
export const menuGroup = cva(MENU_GROUP.base, MENU_GROUP);

const DESTRUCTIVE = "text-danger";

const MENU_LABEL = matrix({
	base: "",
	variants: {
		kind: {
			act: "",
			destructive: DESTRUCTIVE,
		},
	},
	defaultVariants: { kind: "act" },
});
export const menuLabel = cva(MENU_LABEL.base, MENU_LABEL);

const MENU_GLYPH = matrix({
	base: "",
	variants: {
		kind: {
			act: "text-ink-meta",
			destructive: DESTRUCTIVE,
			blocked: "text-ink-disabled",
		},
	},
	defaultVariants: { kind: "act" },
});
export const menuGlyph = cva(MENU_GLYPH.base, MENU_GLYPH);
