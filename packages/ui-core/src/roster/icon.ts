import { cva } from "class-variance-authority";
import { matrix } from "./shared.ts";

const ICON = matrix({
	base: "",
	variants: {
		fit: {
			meta: "size-icon-meta",
			body: "size-icon",
			control: "size-icon-control",
		},
	},
	defaultVariants: { fit: "body" },
});
export const icon = cva(ICON.base, ICON);

export type IconFit = keyof (typeof ICON)["variants"]["fit"];
