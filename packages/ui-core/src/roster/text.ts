import type { RosterEntry, TEXT } from "./shared.ts";

export const textEntry: RosterEntry = {
	states: ["rest"],
};

export type TextRole = Extract<
	keyof (typeof TEXT)["variants"]["role"],
	"body" | "meta"
>;
