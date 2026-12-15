import { cn } from "@slotform/ui-core/cn";
import type { PlaceSpec } from "@slotform/ui-core/descriptors";
import { text } from "@slotform/ui-core/roster/shared";
import { placeRowGlyph } from "@slotform/ui-core/roster/shell";

export const PLACE_COUNT = "text-ink-meta tabular-nums";
export const NAV_ROW_BOX = "flex items-center focus-ring-inside";
export const ROW_SELECTED_PRESS = "hover:bg-ink-body/10";
export const LABEL = "truncate grow";
const GLYPH = "flex shrink-0";

type Ink = "rest" | "selected";

export const placeGlyph = (state?: Ink) => cn(placeRowGlyph({ state }), GLYPH);

export const onTrail = (trail: readonly PlaceSpec[], route: string) =>
	trail.some((one) => one.route === route);

export function placeCurrent(current: boolean, onPath: boolean) {
	if (current) return "page";
	if (onPath) return "true";
	return undefined;
}

export const placeLabel = (state?: Ink) =>
	cn(text({ role: "body" }), placeRowGlyph({ state }), LABEL);
