import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import type { Closed } from "../../../lib/closed.ts";
import { CountBase } from "../../atoms/count/base.tsx";

interface CountProps extends Closed {
	/** The number, or its drawn form where it is capped. A selection paints the figure, inert, until its read lands. */
	value: Datum<number | string>;
}

/** A number in the meta ink at the caption size, its figures at one width. */
export function Count({ value }: CountProps) {
	const [figure] = useSelections([value]);
	if (paints(figure)) return <CountBase value="" painted />;
	return figure.painted ? null : <CountBase value={figure.value} />;
}
