import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import type { ChipFamily } from "@slotform/ui-core/tokens";
import { ChipBase } from "../../atoms/chip/base.tsx";
import type { Closed } from "../../lib/closed.ts";

interface ChipProps extends Closed {
	label: Datum<string>;
	family: Datum<ChipFamily>;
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
