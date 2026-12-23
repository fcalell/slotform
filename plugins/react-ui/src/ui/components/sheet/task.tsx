import type { Mutation } from "@slotform/ui-core/form";
import { FrameHolds } from "@slotform/ui-core/react/read";
import { NO_HOLDS } from "@slotform/ui-core/read";
import { type ReactNode, useState } from "react";
import { SheetBase } from "./base.tsx";
import { type SheetTask, useSheetTask } from "./form.tsx";
import type { SheetProps } from "./index.tsx";

type TaskSheetProps<P extends Mutation> = Pick<
	SheetProps<P>,
	keyof SheetProps<P>
> & {
	nested?: ReactNode;
};

/** The public `Sheet`, with what the sheet outlet hands it: `nested`, the sheet opened after this one, drawn inside this one's dialog. Outside the package's exports. */
export function TaskSheet<P extends Mutation>(given: TaskSheetProps<P>) {
	const [shown, setShown] = useState(given);
	if (given.open && shown !== given) setShown(given);
	const drawn = given.open ? given : shown;
	const task = useSheetTask<P, TaskSheetProps<P>>(
		{ ...drawn, open: given.open },
		[drawn.read],
		false,
	);
	return (
		<HeldSheet
			{...task.shown}
			open={given.open}
			onClose={given.onClose}
			nested={given.nested}
			task={task}
		/>
	);
}

/** A modal `Sheet` over a task held above it, which a docked presentation of the same task can hand over to without losing its edits, run or field. Outside the package's exports. */
export function HeldSheet<P extends Mutation>({
	task,
	...props
}: TaskSheetProps<P> & { task: SheetTask }) {
	return (
		<FrameHolds holds={NO_HOLDS}>
			<SheetBase
				task={task.key}
				acting={task.acting}
				touched={task.touched}
				keeper={task.keeper}
				opener={task.opener}
				open={props.open}
				onClose={props.onClose}
				title={props.title}
				description={props.description}
				back={props.back}
				tabs={props.tabs}
				submit={props.submit}
				read={props.read}
				empty={props.empty}
				fields={task.fields}
				nested={props.nested}
			>
				{props.children}
			</SheetBase>
		</FrameHolds>
	);
}
