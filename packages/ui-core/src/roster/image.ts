import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, matrix, PRESS } from "./shared.ts";

export const imageEntry: RosterEntry = {
	states: [...PRESS, "loading", "error"],
};

export const IMAGE_CAP_LINES = 20;
const IMAGE = matrix({
	base: `border border-edge ${ANSWER}`,
	variants: {
		fit: {
			thumb: "size-[calc(4*var(--spacing-line-body))] rounded-control",
			mini: "size-[calc(var(--spacing-line-body)+var(--spacing-badge))] rounded-chip",
			content:
				"w-full max-h-[calc(20*var(--spacing-line-body))] self-center rounded-card",
			tile: "h-[calc(8*var(--spacing-line-body))] max-w-full rounded-control",
		},
		state: {
			rest: "",
			loading: "bg-skeleton",
			error: "gap-gap p-gap bg-group",
		},
	},
	defaultVariants: { fit: "content", state: "rest" },
});
export const image = cva(IMAGE.base, IMAGE);

const IMAGE_PICTURE = matrix({
	base: "",
	variants: {
		fit: {
			thumb: "size-full",
			mini: "size-full",
			content: "w-full max-h-[calc(20*var(--spacing-line-body))]",
			tile: "size-full",
		},
	},
	defaultVariants: { fit: "content" },
});
export const imagePicture = cva(IMAGE_PICTURE.base, IMAGE_PICTURE);

export const IMAGE_FULL = "p-page";

export const IMAGE_CLOSE = "rounded-control bg-raised shadow-float";

const IMAGE_TILE_NARROWEST = 3 / 4;

export type ImageFit = keyof (typeof IMAGE)["variants"]["fit"];

export function imageAspect(
	fit: ImageFit,
	aspect: number | undefined,
): number | undefined {
	if (fit === "thumb" || fit === "mini") return undefined;
	if (fit === "tile") return Math.max(aspect ?? 1, IMAGE_TILE_NARROWEST);
	return aspect;
}
