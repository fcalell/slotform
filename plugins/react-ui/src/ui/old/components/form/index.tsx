import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type { InputOf, Mutation } from "@slotform/ui-core/form";
import type { FormModelProps } from "@slotform/ui-core/react/form";
import { FORM_CARD, FORM_FOOT } from "@slotform/ui-core/roster/form";
import { CARD_ROWS } from "@slotform/ui-core/roster/shared";
import type { ReactNode } from "react";
import type { BarAct } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import type { Empty } from "../../../lib/empty.tsx";
import { FormRows, FormShell } from "./base.tsx";
import { useStandingForm } from "./derive.tsx";

export { Draft, type DraftState, useDraft } from "./draft.tsx";

interface FormBase<P extends Mutation> extends Closed {
	/** What follows the fields at the card inset, drawn from the input the fields make now, without its secrets: a live preview of what the form would send. */
	after?: (input: Partial<InputOf<P>>) => ReactNode;
	/** The fields' sentence when the `read`'s selection is empty. */
	empty?: Empty;
}

/** A form is its procedure and its field labels: `fields` or `groups`, never both. */
export type FormProps<P extends Mutation = Mutation> = FormModelProps<
	P,
	Offered<BarAct>,
	Empty
> &
	FormBase<P>;

/** A form over a procedure: a card of the fields `fields` names, each drawn from the procedure's input schema (a string a line of text, in the mono with the `mono` hint, an enum a pick (the option list with the `list` hint, the segmented row with `segments`), a string, a number, an object or a union of objects with `options` a pick of one sending the chosen option's value, a boolean a switch, a number a numeric line, a list of an enum, or of strings or objects with `options`, a pick of several (the option list with a checkbox per option with `list`), a date a date line, a string with the `file` hint a file pick whose file is read into the string, a list with the `lines` hint a line per item, an object with the `json` hint mono JSON source), required unless the schema makes it optional (a pick or a switch with a schema `default` always holds a value, so it is required: no empty choice, no optional word) (in a submit form an optional one says so under its label; a form that commits by field marks nothing), with the server's refusal of its value under it, over a bar whose filled act submits the procedure. */
export function Form<P extends Mutation>(props: FormProps<P>) {
	const { form, frame, touch, bar, guards } = useStandingForm(props);
	return (
		<FormShell
			frame={frame}
			touch={touch}
			guards={guards}
			edited={form.edited}
			className={cn(CARD_ROWS, FORM_CARD)}
		>
			<FormRows
				frame={frame}
				groups={form.groups}
				empty={form.empty}
				after={form.after}
				locked={form.locked}
				commit={form.commit}
				conflict={form.conflict}
			>
				{form.children}
			</FormRows>
			{bar ? <div className={cn(FORM_FOOT)}>{bar}</div> : null}
		</FormShell>
	);
}
