import { FieldOwned } from "@slotform/ui-core/react/field";
import type { Datum } from "@slotform/ui-core/read";
import { use } from "react";
import type { Closed } from "../../../lib/closed.ts";
import type { Fielded } from "../../../lib/field.ts";
import { Field, type FieldFacts } from "../form-field/index.tsx";
import { HeldSwitch, SwitchBase } from "./base.tsx";

/** A setting that takes effect at once, on or off. */
export interface SwitchProps
	extends Closed,
		Pick<Fielded, "label" | "description"> {
	/** Whether it is on: a selection paints the track, inert, until its read lands. */
	checked: Datum<boolean>;
	/** Hears the next value when the viewer flips it; return the save's promise to hold the value while it pends. */
	onChange: (checked: boolean) => unknown;
}

/** A switch in its field, the label on its line and the switch at the line's end, the field hosting its draft. Outside the package's exports. */
export function SwitchField({
	field,
	checked,
	onChange,
}: Pick<SwitchProps, "checked" | "onChange"> & { field: FieldFacts }) {
	return (
		<Field {...field} saved={checked} layout="end">
			{({ draft, label }) => (
				<SwitchBase draft={draft} onChange={onChange} label={label} />
			)}
		</Field>
	);
}

/** A track and its thumb, drawn inside a target-sized hit box. Placed alone it is its field: the label on its line with the switch at the line's end, the description under it. */
export function Switch({ checked, onChange, label, description }: SwitchProps) {
	if (use(FieldOwned))
		return <HeldSwitch checked={checked} onChange={onChange} label={label} />;
	return (
		<SwitchField
			field={{ label, description, alone: true }}
			checked={checked}
			onChange={onChange}
		/>
	);
}
