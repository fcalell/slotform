import { formatterFor } from "@slotform/ui-core/format";
import type { shownText } from "@slotform/ui-core/read";
import { text } from "@slotform/ui-core/roster/shared";
import { Painted } from "../../../lib/paint.tsx";

export const LABEL = "wrap-normal";
export const FIGURE = "flex flex-wrap items-baseline gap-y-0 min-w-0";
export const FIGURE_DIGITS = "shrink-0 max-w-full";
export const NUMBER = formatterFor("number");

/** The `line` a cell says under its figure, in meta; `painted` while it is not here, a phrase's filler. Outside the package's exports. */
export function Said(props: {
	line: ReturnType<typeof shownText>;
	at: number;
}) {
	const { line, at } = props;
	if (!line) return null;
	return (
		<p className={text({ role: "meta" })}>
			{line.painted ? <Painted role="phrase" at={at} /> : line.text}
		</p>
	);
}
