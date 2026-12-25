import { FieldOwned } from "@slotform/ui-core/react/field";
import type { Datum } from "@slotform/ui-core/read";
import { use } from "react";
import { useHeldDraft } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import type { Fielded } from "../../../lib/field.ts";
import { Field } from "../form-field/index.tsx";
import { SliderBase } from "./base.tsx";

/** A number picked along a range, its label over the track. */
export interface SliderProps
	extends Closed,
		Pick<Fielded, "label" | "description"> {
	/** The value, between `min` and `max`: a selection paints the track, inert, until its read lands. */
	value: Datum<number>;
	/** Hears each value the viewer moves it to. */
	onChange: (value: number) => void;
	/** Hears the value the viewer lets go of the thumb on (a key's step is one); return the save's promise to hold the value while it pends. */
	onCommit?: (value: number) => unknown;
	/** The value at the track's start. */
	min: number;
	/** The value at the track's end. */
	max: number;
	/** The distance between two values it can take; 1 unless set. */
	step?: number;
	/** An Intl unit identifier (`minute`, `percent`), formatted after the value in the viewer's locale. */
	unit?: string;
}

/** A slider's label and value over its track: the fill up to the thumb, the rest after it, the label naming the thumb (it truncates). */
export function Slider({ label, description, value, ...range }: SliderProps) {
	if (use(FieldOwned))
		return <OwnedSlider label={label} value={value} {...range} />;
	return (
		<Field
			label={label}
			description={description}
			alone
			saved={value}
			layout="own"
		>
			{({ draft }) => <SliderBase {...range} draft={draft} label={label} />}
		</Field>
	);
}

function OwnedSlider({ value, ...rest }: Omit<SliderProps, "description">) {
	return <SliderBase {...rest} draft={useHeldDraft(value)} />;
}
