import type { RosterEntry } from "./shared.ts";

export const cardEntry: RosterEntry = {
	props: ["children"],
	draws: ["CARD_PART", "CARD_BODY"],
	states: ["rest"],
	motion: [],
	owns: {
		colors: ["edge", "surface"],
		radii: ["card"],
		spacing: ["pad", "stack"],
	},
};

export const CARD_BODY = "gap-stack";
