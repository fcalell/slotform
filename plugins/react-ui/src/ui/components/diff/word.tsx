import { cn } from "@slotform/ui-core/cn";
import { PAINT_ROWS } from "@slotform/ui-core/paint";
import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import {
	PROSE_DIFF_BODY,
	PROSE_DIFF_TEXT,
	proseDiffRun,
} from "@slotform/ui-core/roster/diff";
import { CARD, text } from "@slotform/ui-core/roster/shared";
import { diffWords } from "diff";
import { Fragment, type ReactNode, useMemo } from "react";
import { Painted } from "../../lib/paint.tsx";
import { CODE_FRAME } from "../code/frame.ts";

const LINES = "whitespace-pre-line";

export function WordDiff(props: {
	label: string;
	before: Datum<string>;
	after: Datum<string>;
}) {
	const { label, before, after } = props;
	const [from, to] = useSelections([before, after] as const);
	const painted = paints(from) || paints(to);
	const ended = from.painted || to.painted;
	const runs = useMemo(() => {
		if (from.painted || to.painted) return [];
		const parts = diffWords(from.value, to.value);
		let at = 0;
		const drawn: ReactNode[] = [];
		parts.forEach((part, index) => {
			const key = at;
			at += part.value.length;
			const lead = part.value.match(/^\s*/)?.[0] ?? "";
			const trail = part.value.slice(lead.length).match(/\s*$/)?.[0] ?? "";
			const marked = part.value.slice(
				lead.length,
				part.value.length - trail.length,
			);
			if ((!part.added && !part.removed) || !marked) {
				drawn.push(part.value);
				return;
			}
			const previous = parts[index - 1];
			const touching =
				previous !== undefined &&
				(previous.added || previous.removed) &&
				previous.added !== part.added &&
				!/\s$/.test(previous.value) &&
				!lead;
			drawn.push(touching ? " " : lead);
			drawn.push(
				part.removed ? (
					<del key={key} className={proseDiffRun({ kind: "removed" })}>
						{marked}
					</del>
				) : (
					<ins key={key} className={proseDiffRun({ kind: "added" })}>
						{marked}
					</ins>
				),
			);
			drawn.push(trail);
		});
		return drawn;
	}, [from.painted, to.painted, from.value, to.value]);
	if (painted)
		return (
			<div inert className={cn(CARD, CODE_FRAME)}>
				<div className={PROSE_DIFF_BODY}>
					<p className={cn(text({ role: "body" }), PROSE_DIFF_TEXT)}>
						{Array.from({ length: PAINT_ROWS }, (_, at) => (
							<Fragment key={at}>
								{at > 0 ? <br /> : null}
								<Painted role="sentence" at={at} />
							</Fragment>
						))}
					</p>
				</div>
			</div>
		);
	if (ended) return null;
	return (
		// biome-ignore lint/a11y/useSemanticElements: a card holding one paragraph, no form group
		<div role="group" aria-label={label} className={cn(CARD, CODE_FRAME)}>
			<div className={PROSE_DIFF_BODY}>
				<p className={cn(text({ role: "body" }), PROSE_DIFF_TEXT, LINES)}>
					{runs}
				</p>
			</div>
		</div>
	);
}
