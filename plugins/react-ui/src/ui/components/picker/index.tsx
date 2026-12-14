import type { Offered } from "@slotform/ui-core/acts";
import type {
	IconLinkAct,
	Option,
	OptionGroup,
} from "@slotform/ui-core/descriptors";
import { FieldOwned } from "@slotform/ui-core/react/field";
import { useOptions } from "@slotform/ui-core/react/read";
import type { Datum, Fielded } from "@slotform/ui-core/read";
import type { OptionText } from "@slotform/ui-core/reason";
import { type ReactElement, use } from "react";
import type { IconAct } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import { Field, type FieldFacts } from "../form-field/index.tsx";
import { HeldPick, labelThenValue, PickBody, type Picked } from "./body.tsx";
import { FieldTrigger } from "./field.tsx";

interface Shared<V extends string | null> extends Closed {
	/** What it picks, the control's name (a short phrase; wraps). */
	label: string;
	/** Under the control at `field` (a sentence; wraps). */
	description?: string;
	/** What the trigger shows while nothing is picked; the label stands in where it is absent. */
	placeholder?: string;
	/** The options, flat or in labelled groups, as a list or a read; past six a search leads them. */
	options: Fielded<
		readonly Option<V>[] | readonly OptionGroup<V>[],
		OptionText
	>;
	/** `field` (the default): a field box with its label over it; `bar`: a quiet box that names its value after its label, as a toolbar's filter. */
	fit?: "field" | "bar";
	/** The act that makes a new option, ending the list under a hairline: an act that runs, a sheet it opens, or a link to where it is made. Its `label` and `blocked` may be selections, or the whole act one: the row paints while its read waits and stands blocked with the failed sentence once it ended. */
	act?: Offered<IconAct | IconLinkAct>;
}

/** A pick of one option. */
export interface PickOneProps<V extends string | null = string>
	extends Shared<V> {
	/** The chosen option's value. A selection paints the trigger, inert, until its read lands and follows it until the viewer picks. Once its read ended the control stands with no value and a change says why instead. */
	value?: Datum<NoInfer<V>>;
	/** Hears the picked option's value. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: NoInfer<V>) => unknown;
}

/** A pick of several options. */
export interface PickSeveralProps<V extends string | null = string>
	extends Shared<V> {
	/** The chosen options' values. A selection of them paints as a single pick, the stand-in being no array. */
	value: Datum<readonly NoInfer<V>[]>;
	/** Hears the chosen values once an option is ticked or a chip removed. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: NoInfer<V>[]) => unknown;
}

/** A Picker of one option or of several, `V` the option value type. */
export type PickerProps<V extends string | null = string> =
	| PickOneProps<V>
	| PickSeveralProps<V>;

/** A pick in its field, the label beside its trigger, the field hosting its draft. Outside the package's exports. */
export function PickerField<V extends string | null = string>({
	field,
	options,
	placeholder,
	act,
	value,
	onChange,
}: Pick<PickOneProps<V>, "options" | "placeholder" | "act"> &
	Picked<V> & { field: FieldFacts }) {
	const listed = useOptions(options);
	return (
		<Field<V | readonly V[] | undefined>
			{...field}
			saved={value}
			layout="beside"
			nativeLabel={false}
		>
			{({ draft, label, disabled, error }) => (
				<PickBody<V>
					label={label}
					act={act}
					draft={draft}
					onChange={onChange}
					listed={listed}
					line="lone"
					trigger={(face) => (
						<FieldTrigger
							face={face}
							label={label}
							fit="field"
							hint={placeholder}
							invalid={Boolean(error)}
							disabled={disabled === true}
						/>
					)}
				/>
			)}
		</Field>
	);
}

/** The menu pick of one option or of several: a trigger that opens the options in a popover on desktop and in a sheet on touch. */
export function Picker<V extends string | null = string>(
	props: PickOneProps<V>,
): ReactElement;
export function Picker<V extends string | null = string>(
	props: PickSeveralProps<V>,
): ReactElement;
export function Picker<V extends string | null = string>(
	props: PickerProps<V>,
) {
	const owned = use(FieldOwned);
	const { fit = "field", label, description, placeholder, ...pick } = props;
	if (fit === "field" && !owned)
		return (
			<PickerField<V>
				field={{ label, description, alone: true }}
				placeholder={placeholder}
				{...pick}
			/>
		);
	return (
		<HeldPick<V>
			{...pick}
			label={label}
			line="under"
			trigger={(face) => (
				<FieldTrigger
					face={face}
					label={label}
					hint={placeholder ?? label}
					fit={fit}
					say={
						fit === "bar"
							? (option) => labelThenValue(label, option)
							: undefined
					}
				/>
			)}
		/>
	);
}
