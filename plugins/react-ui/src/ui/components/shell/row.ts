import { cn } from "@slotform/ui-core/cn";
import { text } from "@slotform/ui-core/roster/shared";
import { placeRowGlyph } from "@slotform/ui-core/roster/shell";

export const PLACE_COUNT = "text-ink-meta tabular-nums";
export const NAV_ROW_BOX = "flex items-center focus-visible:-outline-offset-2";
export const ROW_SELECTED_PRESS = "hover:bg-ink-body/10";
export const LABEL = "truncate grow";
const GLYPH = "flex shrink-0";

type Ink = "rest" | "selected";

export const placeGlyph = (state?: Ink) => cn(placeRowGlyph({ state }), GLYPH);

export const placeLabel = (state?: Ink) =>
	cn(text({ role: "body" }), placeRowGlyph({ state }), LABEL);
