import type { Offered } from "@slotform/ui-core/acts";
import type { ChosenCount } from "@slotform/ui-core/descriptors";
import type { BarAct } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import type { PendingBarProps } from "../banner/pending.tsx";
import { ActionBarBase } from "./base.tsx";

/** The acts that close a block (a form, a step, a sheet, a confirm), or that apply to the rows chosen in a list. */
export interface ActionBarProps extends Closed {
	/** The acts in reading and Tab order, each with its `key`: pending work, a confirmation and a failure stay with the key when acts reorder or fold. The one `primary` act is filled (in a form it submits); equal choices need none, and emphasis never follows order. A `LinkAct` (a way back, a way home) goes to its route as an anchor. Each act's `label` and `blocked` may be selections, or the whole act one: that act paints while its read waits and stands blocked with the failed sentence once it ended. */
	acts: readonly Offered<BarAct>[];
	/** A chosen bar: one row at the bar's column, with the count, "N of M chosen" at meta, its numbers formatted, at its start (a `Table`'s `choose` set against its rows), then, with `onAll`, a select-all act while the ticked are fewer than `of` and a clear icon while any are ticked, and at its end the more menu holding every act but the primary, then the primary act (a lone act stands as it is). */
	chosen?: ChosenCount;
	/** The server works on a decision: a pending bar takes the bar's place at the bar's own loaded height, so nothing below it moves when `pending` is set or cleared. */
	pending?: PendingBarProps;
}

/** The acts row over its line, beside a chosen count when `chosen` is set; while one act is pending the others ignore the press, and the same act stays busy however the acts reorder. */
export function ActionBar(bar: ActionBarProps) {
	return <ActionBarBase {...bar} />;
}
