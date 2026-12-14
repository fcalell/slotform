import type { Offered } from "@slotform/ui-core/acts";
import type { PickedFile } from "@slotform/ui-core/descriptors";
import { FieldOwned } from "@slotform/ui-core/react/field";
import type { Datum } from "@slotform/ui-core/read";
import { use } from "react";
import type { IconAct } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import type { Fielded } from "../../lib/field.ts";
import { Field, FieldAround, type FieldFacts } from "../form-field/index.tsx";
import { HeldInput, InputBase } from "./base.tsx";
import { CodeField } from "./code.tsx";
import { FileField } from "./file.tsx";
import { HeldProse, ProseBase } from "./prose.tsx";

export type InputKind =
	| "text"
	| "search"
	| "secret"
	| "source"
	| "number"
	| "email"
	| "date";

/** One line of typing. */
export interface TextInputProps extends Closed {
	/** What is typed: `text` (the default), `search` (a toolbar box with its glyph), `secret`, `source` (mono, a machine reads it; at the field's own fit it wraps at any character, the box growing by its lines, and Enter never starts a second), `number` (with `unit`), `email`, or `date` (a day, `<input type="date">`, the value `YYYY-MM-DD`). */
	kind?: InputKind;
	/** The value (text; one line, scrolls in the field, a `source` one wraps in it). */
	value: Datum<string>;
	/** Hears every keystroke's value. */
	onChange: (value: string) => void;
	/** Hears the value once the viewer is done with it: on leaving the field or on Enter, only when it changed since focus; Escape then puts back the value at focus and leaves the field. */
	onCommit?: (value: string) => unknown;
	/** The hint drawn while the value is empty; never the field's name (a short phrase; truncates). */
	placeholder?: string;
	/** A `number`'s unit, drawn after the value (a word; truncates past the short measure, 20 characters). */
	unit?: string;
	/** An icon act inside the field's end (copy, reveal, add); Enter in the field presses it, except in a `secret`, where Enter commits and only a press runs the act (a Remove). Its `label` and `blocked` may be selections, or the whole act one: the glyph paints while its read waits and stands blocked with the failed sentence as its name once it ended. */
	act?: Offered<IconAct>;
	/** Takes the focus when it mounts, with the caret at the end of its value: pass it for a field that replaces what the viewer was reading. A field on a form that loads with the page leaves it off. */
	autoFocus?: boolean;
}

/** Many lines of typing, in a box that grows with its value from three lines. */
export interface ProseProps extends Closed {
	/** The value (text; wraps). A selection paints the box, inert, until its read lands and follows it until the viewer types. Once its read ended the control stands with no value and a change says why instead. */
	value: Datum<string>;
	/** Hears every keystroke's value. */
	onChange: (value: string) => void;
	/** Hears the value once the viewer leaves the field having changed it since focus (Enter is a new line); Escape then puts back the value at focus and leaves the field. */
	onCommit?: (value: string) => unknown;
	/** The hint drawn while the value is empty; never the field's name (a short phrase; wraps). */
	placeholder?: string;
	/** Mono, for text a machine reads, with its indentation kept. */
	source?: boolean;
	/** A word budget: draws the count against it, in the error ink once over. */
	budget?: number;
	/** Takes the focus when it mounts, with the caret at the end of its value: pass it for a field that replaces what the viewer was reading. A field on a form that loads with the page leaves it off. */
	autoFocus?: boolean;
}

/** A one-time code, one box per digit. */
export interface CodeInputProps extends Closed {
	/** How many digits the code has, one box each. */
	length: number;
	/** The digits typed so far. */
	value: string;
	/** Hears the digits on every change; anything but a digit is dropped. */
	onChange: (value: string) => void;
	/** Hears the code once its last digit lands. */
	onComplete?: (value: string) => unknown;
}

/** One file chosen or dropped. */
export interface FilePickProps extends Closed {
	/** The chosen file; `null` while none is. */
	value: PickedFile | null;
	/** Hears the chosen file, or `null` once it is removed. A file `accept` does not name never reaches it. */
	onChange: (file: PickedFile | null) => void;
	/** The types it takes: MIME types or families (`text/csv`, `image/*`) and extensions (`.har`). */
	accept: readonly string[];
}

/** What is typed or picked, by `kind`: a line of text (the default), `prose`, a one-time `code`, or a `file`. */
export type InputProps = Fielded &
	(
		| TextInputProps
		| (ProseProps & { kind: "prose" })
		| (CodeInputProps & { kind: "code" })
		| (FilePickProps & { kind: "file" })
	);

function Bare({ props, label }: { props: InputProps; label: string }) {
	switch (props.kind) {
		case "prose":
			return <HeldProse {...props} />;
		case "code":
			return <CodeField {...props} />;
		case "file":
			return <FileField {...props} />;
		default:
			return <HeldInput {...props} named={label} />;
	}
}

/** A line of typing in its field, the label beside it, the field hosting its draft. Outside the package's exports. */
export function InputField({
	field,
	...input
}: TextInputProps & { field: FieldFacts }) {
	return (
		<Field {...field} saved={input.value} layout="beside">
			{({ draft }) => <InputBase {...input} draft={draft} />}
		</Field>
	);
}

/** Prose in its field, the label at the top of its box, the field hosting its draft. Outside the package's exports. */
export function ProseField({
	field,
	...prose
}: ProseProps & { field: FieldFacts }) {
	return (
		<Field {...field} saved={prose.value} layout="top">
			{({ draft }) => <ProseBase {...prose} draft={draft} />}
		</Field>
	);
}

/** A field, named by its `label`: placed alone it draws its label over the box and its `description`, or its `error` (a refused save's reason too, until the next change), under it; in a `Form`'s field or a `Toolbar` the owner names it and nothing is drawn around it, and a `search` names itself. */
export function Input(allProps: InputProps) {
	const { label, description, optional, error, ...props } = allProps;
	const owned = use(FieldOwned);
	const control = props as InputProps;
	if (owned || control.kind === "search")
		return <Bare props={control} label={label} />;
	const field = { label, description, optional, error, alone: true };
	switch (control.kind) {
		case "prose": {
			const { kind: _, ...prose } = control;
			return <ProseField field={field} {...prose} />;
		}
		case "code":
		case "file":
			return (
				<FieldAround field={field}>
					<Bare props={control} label={label} />
				</FieldAround>
			);
		default:
			return <InputField field={field} {...control} />;
	}
}
