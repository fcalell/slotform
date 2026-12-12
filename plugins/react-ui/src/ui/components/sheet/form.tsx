import { cn } from "@slotform/ui-core/cn";
import type { ProcedureCall } from "@slotform/ui-core/form";
import type { Acting } from "@slotform/ui-core/react/acts";
import { useFrame } from "@slotform/ui-core/react/read";
import { useTouched } from "@slotform/ui-core/react/touched";
import { FORM_FOOT, FORM_FOOT_STUCK } from "@slotform/ui-core/roster/form";
import { ROWS } from "@slotform/ui-core/roster/shared";
import { type ReactNode, useState } from "react";
import { useAct } from "../../lib/act.ts";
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
	acting: Acting<number>;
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
			>
				{form.children}
			</FormRows>
			{bar ? <div className={cn(FORM_FOOT, FORM_FOOT_STUCK)}>{bar}</div> : null}
		</FormShell>
	);
}

/** A sheet's form, the modal and the docked one's: the sheet's run, which its foot's act and its form's bar share (one act pends at a time, and the dismissal is held while it runs), and the form's rows, its edits dropped as the sheet opens again, on the render that sees it open. */
export function useSheetForm<P extends ProcedureCall>(
	form: FormProps<P> | undefined,
	open: boolean,
	outer: readonly unknown[],
	opens: boolean,
): { acting: Acting<number>; fields: ReactNode } {
	const acting = useAct<number>("line");
	const derived = useDerivedForm(form, false, opens);
	const [wasOpen, setWasOpen] = useState(open);
	if (open !== wasOpen) {
		setWasOpen(open);
		if (open) derived.clear();
	}
	return {
		acting,
		fields: derived.frame ? (
			<SheetForm
				form={derived.frame}
				acting={acting}
				outer={[...outer, ...derived.outer]}
			/>
		) : undefined,
	};
}
