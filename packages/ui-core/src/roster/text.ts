import type { RosterEntry, TEXT } from "./shared.ts";

export const textEntry: RosterEntry = {
	props: ["kind", "children"],
	draws: [
		"TEXT.role.body",
		"TEXT.role.meta",
		"TEXT_STRONG.role.body",
		"TEXT_STRONG.role.meta",
	],
	states: ["rest"],
	motion: [],
	owns: {
		roles: ["body", "meta"],
		colors: ["ink-body", "ink-meta"],
		sizes: ["measure"],
	},
};

export type TextRole = Extract<
	keyof (typeof TEXT)["variants"]["role"],
	"body" | "meta"
>;
