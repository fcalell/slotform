import type { ProcedureCall } from "@slotform/ui-core/form";
import type { Selection } from "@slotform/ui-core/read";
import type { ReactNode } from "react";
import type { Closed } from "../../lib/closed.ts";
import type { Empty } from "../../lib/empty.tsx";
import type { FormProps } from "../form/index.tsx";
import type { SheetSubmit } from "./base.tsx";
import { TaskSheet } from "./task.tsx";

export type { Acknowledge, SheetSubmit } from "./base.tsx";

/** The sheet an act opens, or a `Pane`'s or a `Thread`'s docked one, over the procedure its form submits (`P`, read off the form's `act`, so `onDone` hears that procedure's output): a `Sheet`'s props but the two its holder owns, `open` and `onClose` (the sheet outlet, for an act's). */
export interface ActSheetProps<P extends ProcedureCall = ProcedureCall>
	extends Closed {
	/** The sheet's heading, which names it (a short phrase; wraps). */
	title: string;
	/** Under the title (a sentence; wraps). */
	description?: string;
	/** A second page's way back: the back act stands first in the head, on touch in the close act's place. */
	back?: () => void;
	/** The act that completes the task, in the foot after the body: after Cancel on the desktop, alone on touch. */
	submit?: SheetSubmit;
	/** What the body holds, read once for the frame: while it waits the body's leaves paint and the submit with them, inert; its failure and a missing record stand in the body's place, the submit blocked with the failed sentence. */
	read?: Selection<unknown>;
	/** The body's sentence when the `read`'s selection is empty. */
	empty?: Empty;
	/** A form the body ends with, a `Form`'s props (its procedure, its fields): its rows flush on the sheet after the body's parts, its bar stuck to the body's foot; the sheet asks "Discard your edit?" when it closes while the form stands edited (Escape, a press outside, the close act, Cancel), and the viewer's edits are dropped as it opens again. */
	form?: FormProps<P>;
	/** The body's parts, ahead of the `form`, at the card inset. */
	children?: ReactNode;
}

/** A task over the page. */
export interface SheetProps<P extends ProcedureCall = ProcedureCall>
	extends ActSheetProps<P> {
	/** The sheet is open. */
	open: boolean;
	/** Hears Escape, a press outside, the close act and Cancel, once an edited form has been discarded. */
	onClose: () => void;
}

/** On the desktop a card centred across the scrim, its top a static inset under the viewport's top at every size, capped at the viewport less the page inset below it with its body scrolling, its head (the title over the description beside the close act) over the body and the foot; on touch a bottom sheet with the close act first and the submit in the foot after the body, a blocked submit's reason under the submit. */
export const Sheet: <P extends ProcedureCall>(
	props: SheetProps<P>,
) => ReactNode = TaskSheet;
