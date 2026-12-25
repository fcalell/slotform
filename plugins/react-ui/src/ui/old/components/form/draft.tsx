import {
	TouchedContext,
	useEditedByValue,
	useTouchState,
} from "@slotform/ui-core/react/touched";
import { sameDeep } from "@slotform/ui-core/same-by";
import { type ReactNode, useState } from "react";
import { useLeaveGuard } from "../../../lib/leave.ts";

/** What the viewer is changing where no `Form` holds it, by name. */
export interface DraftState<T extends object> {
	/** The values as they stand now. */
	value: T;
	/** Sets the values it is given and keeps the rest. */
	change: (next: Partial<T>) => void;
	/** A value differs from its first: one put back un-edits the draft. */
	edited: boolean;
}

/** Holds the fields of a sheet or a page that no procedure's `Form` can draw, from their first values, and says whether they stand edited: a sheet's `edited`, a `Draft`'s. */
export function useDraft<T extends object>(first: T): DraftState<T> {
	const [from] = useState(first);
	const [value, setValue] = useState(from);
	return {
		value,
		change: (next) => setValue((last) => ({ ...last, ...next })),
		edited: !sameDeep(from, value),
	};
}

/** Fields that stand on a page outside a `Form`: leaving the page asks "Discard your edit?" while they are `edited`, and the filled act of an `ActionBar` inside it, or one with a `to`, leaves without asking. In a sheet, give the sheet `edited` instead. */
export function Draft(props: {
	/** Whether leaving now would lose something the viewer would mind redoing: text they wrote, a set of choices. */
	edited: boolean;
	/** The fields and the acts that keep them. */
	children: ReactNode;
}) {
	const [touch] = useTouchState();
	useLeaveGuard(touch.leave, true);
	useEditedByValue(touch, props.edited);
	return <TouchedContext value={touch}>{props.children}</TouchedContext>;
}
