import type { RosterEntry } from "./shared.ts";
import { ANSWER, PRESS } from "./shared.ts";

export const sliderEntry: RosterEntry = {
	states: [...PRESS, "disabled"],
};

export const SLIDER = "gap-gap";
export const SLIDER_HEAD = "gap-stack";
export const SLIDER_LABEL =
	"text-old-body leading-old-body font-normal text-ink-meta";
export const SLIDER_VALUE =
	"max-w-measure-short tabular-nums text-old-body leading-old-body font-normal text-ink-body";

export const SLIDER_TRACK = "w-full min-h-line-body";

export const SLIDER_FILL = `h-[calc(2*var(--spacing-hairline))] rounded-full bg-toggle-on ${ANSWER}`;

export const SLIDER_REST =
	"h-[calc(2*var(--spacing-hairline))] rounded-full bg-edge-strong";

export const SLIDER_THUMB = `size-icon-meta rounded-full border border-edge-strong bg-old-surface ${ANSWER}`;
