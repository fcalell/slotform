import type { Offered } from "@slotform/ui-core/acts";
import type { ChosenCount, LinkAct } from "@slotform/ui-core/descriptors";
import type { Act } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import type { PendingBarProps } from "../banner/pending.tsx";
import { ActionBarBase } from "./base.tsx";

/** The acts that close a block (a form, a step, a sheet, a confirm), or that apply to the rows chosen in a list. */
export interface ActionBarProps extends Closed {
	/** The acts in reading order, the one filled act last; a `LinkAct` (a way back, a way home) goes to its route as an anchor, quiet unless it is the filled act. Each act's `label` and `blocked` may be selections, or the whole act one: that act paints while its read waits and stands blocked with the failed sentence once it ended. */
	acts: readonly Offered<Act | LinkAct>[];
	/** A chosen bar: one row at the bar's column, with the count, "N of M chosen" at meta, its numbers formatted, at its start (a `Table`'s `choose` set against its rows), then, with `onAll`, a select-all act while the ticked are fewer than `of` and a clear icon while any are ticked, and at its end the more menu holding every act but the last, then the filled act. */
	chosen?: ChosenCount;
	/** The server works on a decision: a pending bar takes the bar's place at the bar's own loaded height, so nothing below it moves when `pending` is set or cleared. */
	pending?: PendingBarProps;
}

/** The acts row over its line, beside a chosen count when `chosen` is set; while one act is pending the others ignore the press. */
export function ActionBar(bar: ActionBarProps) {
	return <ActionBarBase {...bar} />;
}
