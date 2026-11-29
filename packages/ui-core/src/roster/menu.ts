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

const MENU_LABEL = matrix({
	base: "",
	variants: {
		kind: {
			act: "",
			destructive: "text-danger",
		},
	},
	defaultVariants: { kind: "act" },
});
export const menuLabel = cva(MENU_LABEL.base, MENU_LABEL);
