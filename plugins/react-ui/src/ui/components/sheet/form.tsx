import { cn } from "@slotform/ui-core/cn";
import type { Mutation } from "@slotform/ui-core/form";
import type { Acting } from "@slotform/ui-core/react/acts";
import { useFrame } from "@slotform/ui-core/react/read";
import {
	usePageTurn,
	useTouched,
	useTouchState,
} from "@slotform/ui-core/react/touched";
import { FORM_FOOT, FORM_FOOT_STUCK } from "@slotform/ui-core/roster/form";
import { ROWS } from "@slotform/ui-core/roster/shared";
import { type ReactNode, useEffect, useState } from "react";
import { useAct } from "../../lib/act.ts";
import type { FieldKeeper } from "../../lib/kept-field.ts";
import { useLeaveGuard } from "../../lib/leave.ts";
import { useOpener } from "../../lib/opener.ts";
import {
	type FormFrameProps,
	FormRows,
	FormShell,
	useFormBar,
} from "../form/base.tsx";
import { useDerivedForm } from "../form/derive.tsx";
import type { FormProps } from "../form/index.tsx";

function SheetForm(props: {
	form: FormFrameProps;
	outer: readonly unknown[];
	acting: Acting<string>;
}) {
	const { form } = props;
	const touch = useTouched();
	const frame = useFrame(form.read);
	const bar = useFormBar(form.bar, frame, props.outer, props.acting);
	return (
		<FormShell
			frame={frame}
			touch={touch}
			guards={false}
			edited={form.edited}
			className={ROWS}
		>
			<FormRows
				frame={frame}
				groups={form.groups}
				empty={form.empty}
				after={form.after}
				locked={form.locked}
				commit={form.commit}
			>
				{form.children}
			</FormRows>
			{bar ? <div className={cn(FORM_FOOT, FORM_FOOT_STUCK)}>{bar}</div> : null}
		</FormShell>
	);
}

/** What a sheet's task holds whichever presentation draws it: the run its foot's act and its form's bar share (one act pends at a time, and the dismissal is held while it runs), the touched state the dismissal and a leave of the page ask about, the field the viewer was in, the control it was opened from, which takes focus back as it closes, and the form's rows. */
export interface SheetTask {
	acting: Acting<string>;
	touched: ReturnType<typeof useTouchState>;
	keeper: FieldKeeper;
	opener: () => HTMLElement | null;
	fields: ReactNode;
}

/** A sheet's task, held above its presentation so a docked sheet and a modal one draw the same edits, run and field: the form's edits and the touched state are dropped as the sheet closes or turns its page. */
export function useSheetTask<P extends Mutation>(
	sheet: {
		open: boolean;
		title: string;
		description?: string;
		form?: FormProps<P>;
		edited?: boolean;
	},
	outer: readonly unknown[],
	opens: boolean,
): SheetTask {
	const { open, form, edited } = sheet;
	if (form && edited !== undefined)
		throw new Error(
			"A sheet takes `edited` or a `form`, not both: a form's fields decide whether it stands edited.",
		);
	const acting = useAct<string>("line");
	const touched = useTouchState();
	const [{ leave }, setTouched] = touched;
	useEffect(() => {
		if (edited !== undefined) leave.edit(edited);
	}, [leave, edited, open]);
	useLeaveGuard(leave, open && form?.commit !== "field");
	usePageTurn(open, sheet.title, sheet.description, () => setTouched(false));
	const [keeper] = useState<FieldKeeper>(() => ({ current: null }));
	const opener = useOpener(open);
	const derived = useDerivedForm(form, false, opens);
	const [wasOpen, setWasOpen] = useState(open);
	if (open !== wasOpen) {
		setWasOpen(open);
		derived.clear();
	}
	return {
		acting,
		touched,
		keeper,
		opener,
		fields: derived.frame ? (
			<SheetForm
				form={derived.frame}
				acting={acting}
				outer={[...outer, ...derived.outer]}
			/>
		) : undefined,
	};
}
