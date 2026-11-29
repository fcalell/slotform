import type { RosterEntry } from "./shared.ts";
import { PRESS } from "./shared.ts";

export const sliderEntry: RosterEntry = {
	states: [...PRESS, "disabled"],
};

export const SLIDER = "gap-gap";
export const SLIDER_HEAD = "gap-stack";
export const SLIDER_LABEL = "text-body leading-body font-normal text-ink-meta";
export const SLIDER_VALUE =
	"max-w-measure-short tabular-nums text-body leading-body font-normal text-ink-body";
