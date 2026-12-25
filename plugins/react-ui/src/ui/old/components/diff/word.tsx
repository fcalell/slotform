import { cn } from "@slotform/ui-core/cn";
import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import {
	PROSE_DIFF_BODY,
	PROSE_DIFF_TEXT,
	proseDiffRun,
} from "@slotform/ui-core/roster/diff";
import { text } from "@slotform/ui-core/roster/shared";
import { diffWords } from "diff";
import { type ReactNode, useMemo } from "react";
import { PaintedLines } from "../../../lib/paint.tsx";
import { CODE_CARD } from "../code/frame.ts";

const LINES = "whitespace-pre-line";

export function WordDiff(props: {
	label: string;
	before: Datum<string>;
	after: Datum<string>;
}) {
	const { label, before, after } = props;
	const [from, to] = useSelections([before, after] as const);
	const painted = paints(from) || paints(to);
	const was = from.painted ? undefined : from.value;
	const is = to.painted ? undefined : to.value;
	const runs = useMemo(() => {
		if (was === undefined || is === undefined) return [];
		const parts = diffWords(was, is);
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
	}, [was, is]);
	if (painted)
		return (
			<div inert className={CODE_CARD}>
				<div className={PROSE_DIFF_BODY}>
					<p className={cn(text({ role: "body" }), PROSE_DIFF_TEXT)}>
						<PaintedLines between={<br />} />
					</p>
				</div>
			</div>
		);
	if (was === undefined || is === undefined) return null;
	return (
		// biome-ignore lint/a11y/useSemanticElements: a card holding one paragraph, no form group
		<div role="group" aria-label={label} className={CODE_CARD}>
			<div className={PROSE_DIFF_BODY}>
				<p className={cn(text({ role: "body" }), PROSE_DIFF_TEXT, LINES)}>
					{runs}
				</p>
			</div>
		</div>
	);
}
