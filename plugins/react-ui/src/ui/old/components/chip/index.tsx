import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import type { ChipFamily } from "@slotform/ui-core/tokens";
import type { Closed } from "../../../lib/closed.ts";
import { ChipBase } from "../../atoms/chip/base.tsx";

interface ChipProps extends Closed {
	/** The value (a word; truncates past the short measure). A selection paints the pill, inert, until its read lands. */
	label: Datum<string>;
	/** The family of values it belongs to, one hue per family across screens. A selection paints the pill like a `label` does. */
	family: Datum<ChipFamily>;
	/** Adds the remove act, a round disc closing the right end of the pill. */
	onRemove?: () => void;
}

/** An outlined pill, a dot in the family's hue before the label in the body ink (the neutral family, which has no hue, the label alone on its soft ground, no edge); its one act removes the value. */
export function Chip({ label, family, onRemove }: ChipProps) {
	const [word, hue] = useSelections([label, family]);
	if (paints(word) || paints(hue))
		return <ChipBase label="" family="neutral" painted />;
	if (word.painted || hue.painted) return null;
	return <ChipBase label={word.value} family={hue.value} onRemove={onRemove} />;
}
