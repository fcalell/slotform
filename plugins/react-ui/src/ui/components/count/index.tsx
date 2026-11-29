import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import { CountBase } from "../../atoms/count/base.tsx";
import type { Closed } from "../../lib/closed.ts";

interface CountProps extends Closed {
	value: Datum<number | string>;
}

/** A number in the meta ink at the caption size, its figures at one width. */
export function Count({ value }: CountProps) {
	const [figure] = useSelections([value]);
	if (paints(figure)) return <CountBase value="" painted />;
	return figure.painted ? null : <CountBase value={figure.value} />;
}
