import type { Offered } from "@slotform/ui-core/acts";
import type { Mutation } from "@slotform/ui-core/form";
import { OpenedSheet } from "@slotform/ui-core/react/sheets";
import { isSelection, type Selection } from "@slotform/ui-core/read";
import { closeOnResolve, closeSheet } from "@slotform/ui-core/sheets";
import { type ReactNode, use } from "react";
import type { Act } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import type { Empty } from "../../../lib/empty.tsx";
import type { FormProps } from "../form/index.tsx";
import type { Acknowledge } from "./base.tsx";
import type { SheetTabs } from "./tabs.tsx";
import { TaskSheet } from "./task.tsx";

export { useDiscard } from "../../../lib/leave.ts";
export type { Acknowledge, SheetSubmit } from "./base.tsx";
export type { SheetTab, SheetTabs } from "./tabs.tsx";

interface SheetBody extends Closed {
	/** The sheet's heading, which names it (a short phrase; wraps). */
	title: string;
	/** Under the title (a sentence; wraps). */
	description?: string;
	/** A second page's way back: the back act stands first in the head, on touch in the close act's place. */
	back?: () => void;
	/** Views of one subject (an inspector's General, Inputs, Outputs): a tab track under the title, docked or modal alike, outside the scrolling body; the children are the chosen tab's parts. */
	tabs?: SheetTabs;
	/** What the body holds, read once for the frame: while it waits the body's leaves paint and the submit with them, inert; its failure and a missing record stand in the body's place, the submit blocked with the failed sentence. */
	read?: Selection<unknown>;
	/** The body's sentence when the `read`'s selection is empty. */
	empty?: Empty;
	/** What the sheet is about, where its `form` does not tell: another subject is another task, whose act's outcome and touched state are its own. */
	subject?: unknown;
	/** The body's parts, ahead of the `form`, at the card inset. */
	children?: ReactNode;
}

interface FormSheet<P extends Mutation> extends SheetBody {
	/** A form the body ends with, a `Form`'s props (its procedure, its fields): its rows flush on the sheet after the body's parts, its bar stuck to the body's foot; the sheet asks "Discard your edit?" when it closes while the form stands edited (Escape, a press outside, the close act, Cancel) and when the page is left under it, and the viewer's edits are dropped as it closes. */
	form?: FormProps<P>;
	/** The acknowledgement that closes the sheet (`{ label }` alone), in its foot. */
	submit?: Acknowledge;
	/** Not given with `form`, whose fields decide; without one, as beside an act. */
	edited?: boolean;
}

interface EditedSheet extends SheetBody {
	/** The act that completes the task, in the foot after the body: after Cancel on the desktop, alone on touch. Its `label` and `blocked` may be selections, or the whole act one: it paints while its read waits and stands blocked with the failed sentence once it ended. */
	submit?: Offered<Act>;
	/** Whether closing now would lose something the viewer would mind redoing (text they wrote, a set of choices): the sheet then asks "Discard your edit?" when it closes (Escape, a press outside, the close act, Cancel) and when the page is left under it, docked or modal alike; its submit closes it without asking. `useDraft` says it for what the body holds; `false` where nothing in it is worth the question. */
	edited: boolean;
	/** Not given with an act of the sheet's own: a form brings its bar. */
	form?: undefined;
}

/** An `ActSheet`'s props, or a `Pane`'s or a `Thread`'s docked sheet's, over the procedure its form submits (`P`, read off the form's `act`, so `onDone` hears that procedure's output): a `Sheet`'s props but the two its holder owns, `open` and `onClose` (the sheet outlet, for an act's). A sheet completed by an act of its own says whether it stands `edited`. */
export type ActSheetProps<P extends Mutation = Mutation> =
	FormSheet<P> | EditedSheet;

/** A task over the page. */
export type SheetProps<P extends Mutation = Mutation> = ActSheetProps<P> & {
	/** The sheet is open. */
	open: boolean;
	/** Hears Escape, a press outside, the close act and Cancel, once an edited form has been discarded. */
	onClose: () => void;
};

/** On the desktop a card centred across the scrim, its top a static inset under the viewport's top at every size, capped at the viewport less the page inset below it with its body scrolling, its head (the title over the description beside the close act) over the body and the foot; on touch a bottom sheet with the close act first and the submit in the foot after the body, a blocked submit's reason under the submit. */
export const Sheet: <P extends Mutation>(props: SheetProps<P>) => ReactNode =
	TaskSheet;

/** The sheet an act opens, drawn as a `Sheet` the outlet opens and closes: what an act's `sheet` component renders, its state its own (a form's draft, its own `useState`) and its reads its own; the sheet closes once its form's `onDone` or its `submit`'s `onAct` resolves, once an act inside it with `close` resolves, and as the location changes. */
export function ActSheet<P extends Mutation>(props: ActSheetProps<P>) {
	const opened = use(OpenedSheet);
	if (!opened)
		throw new Error(
			"`ActSheet` draws only as the sheet an act opens: give the component that renders it as an act's `sheet`, or draw a `Sheet` with its own `open` and `onClose`.",
		);
	const { id, open, nested } = opened;
	const { form, submit } = props;
	const closing = <S extends object>(act: S) => ({
		...act,
		close: true as const,
	});
	return (
		<TaskSheet<P>
			{...props}
			open={open}
			onClose={() => closeSheet(id)}
			nested={nested}
			form={
				form && {
					...form,
					onDone: (output, input) =>
						closeOnResolve(id, form.onDone?.(output, input)),
				}
			}
			submit={
				submit &&
				(isSelection(submit) ? submit.select(closing) : closing(submit))
			}
		/>
	);
}
