import { cn } from "@slotform/ui-core/cn";
import { PROSE, PROSE_BLOCKS } from "@slotform/ui-core/roster/prose";
import { text } from "@slotform/ui-core/roster/shared";
import { Painted } from "../../../lib/paint.tsx";

const COLUMN = "flex flex-col min-w-0";
const STACK = "flex flex-col";
const PAINTED_LINE = "block overflow-hidden whitespace-nowrap";

/** A markdown text that is not here, in the column's box, inert: one paragraph of `lines` clipped lines (a Prose paints `PAINT_ROWS` lines: a text block of unknown length paints that many lines). */
export function PaintedProse({
	lines,
	at = 0,
}: {
	lines: number;
	/** The filler's place among the painted ones around it (`Painted`'s `at`), so a list's painted messages differ in length. */
	at?: number;
}) {
	return (
		<div inert data-measure="" className={cn(PROSE, COLUMN)}>
			<div className={cn(PROSE_BLOCKS, STACK)}>
				<p className={text({ role: "body" })}>
					{Array.from({ length: lines }, (_, line) => (
						<span key={line} className={PAINTED_LINE}>
							<Painted role="sentence" at={at + line} />
						</span>
					))}
				</p>
			</div>
		</div>
	);
}
