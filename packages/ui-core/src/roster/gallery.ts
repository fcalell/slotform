import type { RosterEntry } from "./shared.ts";
import { PRESS } from "./shared.ts";

export const galleryEntry: RosterEntry = {
	props: ["items"],
	draws: [
		"PAINT.kind.box",
		"GALLERY",
		"GALLERY_TILE",
		"IMAGE.fit.tile",
		"IMAGE_PICTURE.fit.tile",
		"IMAGE_FULL",
		"IMAGE_CLOSE",
		"IMAGE_FAILED_INK",
		"ICON.fit.body",
		"ICON_BUTTON.fit.body",
		"TEXT.role.meta",
		"SCRIM",
		"LAYER_CARD",
		"LAYER_SCRIM",
	],
	states: [...PRESS, "loading", "error"],
	motion: ["answer", "give", "layer", "wait"],
	owns: {
		roles: ["meta"],
		colors: [
			"edge",
			"edge-hover",
			"ink-body",
			"skeleton",
			"group",
			"ink-meta",
			"raised",
			"scrim",
		],
		radii: ["control", "card"],
		spacing: ["page", "gap", "badge"],
		sizes: ["line-body", "icon", "control"],
		elevation: ["float"],
	},
};

export const GALLERY = "flex flex-row flex-wrap items-start gap-gap";
export const GALLERY_TILE = "flex min-w-0 max-w-full flex-col gap-badge";
