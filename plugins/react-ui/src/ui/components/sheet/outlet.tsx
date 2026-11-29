import {
	type DrawnSheet,
	useDrawnSheets,
} from "@slotform/ui-core/react/sheets";
import { closeOnResolve, closeSheet } from "@slotform/ui-core/sheets";
import type { ReactNode } from "react";
import type { ActSheetProps } from "./index.tsx";
import { TaskSheet } from "./task.tsx";

function OpenedSheet(props: { drawn: DrawnSheet; nested: ReactNode }) {
	const { drawn, nested } = props;
	const sheet = drawn.sheet as ActSheetProps;
	const { submit, form } = sheet;
	return (
		<TaskSheet
			{...sheet}
			open={drawn.open}
			onClose={() => closeSheet(drawn.id)}
			nested={nested}
			form={
				form && {
					...form,
					onDone: (output: unknown, input: unknown) =>
						closeOnResolve(
							drawn.id,
							(
								form.onDone as
									| ((output: unknown, input: unknown) => unknown)
									| undefined
							)?.(output, input),
						),
				}
			}
			submit={
				submit?.onAct
					? {
							...submit,
							onAct: () => closeOnResolve(drawn.id, submit.onAct?.()),
						}
					: submit
			}
		/>
	);
}

/** The sheets acts open (`openSheet`, `@slotform/ui-core/sheets`), each later one drawn inside the one before it, as Base UI nests dialogs. Outside the package's exports: a root container's host draws it. */
export function SheetOutlet() {
	return useDrawnSheets().reduceRight<ReactNode>(
		(nested, drawn) => (
			<OpenedSheet key={drawn.id} drawn={drawn} nested={nested} />
		),
		null,
	);
}
