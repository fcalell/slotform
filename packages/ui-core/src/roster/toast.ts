import type { RosterEntry } from "./shared.ts";

export const toastEntry: RosterEntry = {
	states: ["rest"],
};

export const TOAST =
	"w-toast pl-pad pr-gap py-gap gap-gap rounded-card bg-raised border border-edge-raised shadow-float";
export const LAYER_TOAST =
	"transition-[translate,transform,opacity] duration-base [transition-timing-function:var(--ease-in-out),var(--ease-out),var(--ease-out)] data-starting-style:[transform:translateY(var(--spacing-gap))] data-starting-style:opacity-0 data-ending-style:[transform:translateY(var(--spacing-gap))] data-ending-style:opacity-0 data-ending-style:[transition-timing-function:var(--ease-in-out),var(--ease-in),var(--ease-in)] [transform:translateX(var(--toast-swipe-movement-x))] data-swiping:select-none data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+100%))]";
