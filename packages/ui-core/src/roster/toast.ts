import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { matrix } from "./shared.ts";

export const toastEntry: RosterEntry = {
	states: ["rest"],
};

const TOAST_STATE = matrix({
	base: "",
	variants: {
		tone: {
			active: "text-accent-ink",
			running: "text-accent-ink",
			waiting: "text-ink-meta",
			idle: "text-ink-meta",
			done: "text-ok",
			attention: "text-warn",
			failed: "text-danger",
		},
	},
});
export const toastState = cva(TOAST_STATE.base, TOAST_STATE);

export const TOAST =
	"w-toast pl-pad pr-gap py-gap gap-gap rounded-card bg-raised border border-edge-raised shadow-float";
export const LAYER_TOAST =
	"transition-[translate,transform,opacity] duration-base [transition-timing-function:var(--ease-in-out),var(--ease-out),var(--ease-out)] data-starting-style:[transform:translateY(var(--spacing-gap))] data-starting-style:opacity-0 data-ending-style:[transform:translateY(var(--spacing-gap))] data-ending-style:opacity-0 data-ending-style:[transition-timing-function:var(--ease-in-out),var(--ease-in),var(--ease-in)]";
