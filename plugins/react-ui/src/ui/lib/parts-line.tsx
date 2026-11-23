import { cn } from "@slotform/ui-core/cn";
import { META_TAIL } from "@slotform/ui-core/runs";
import { Fragment, type ReactNode } from "react";

// A text line of parts a middle dot apart: docs/architecture/plugins/react-ui.md, "Text".

/** Parts a middle dot apart as one text, the dot after a part and outside its box, so a line breaks after a dot. The parts are the line's children, so the caller draws the line's box and `className` styles each part's box (a box that stands whole while it fits the line). Outside the package's exports. */
export function PartsLine(props: {
	parts: readonly ReactNode[];
	className?: string;
}) {
	const { parts, className } = props;
	return parts.map((part, at) => (
		<Fragment key={at}>
			{at > 0 ? META_TAIL : null}
			<span className={cn(className)}>{part}</span>
		</Fragment>
	));
}

// A trail as a line: cut at its start, so the nearest place stands. The
// trail's box runs right to left, which puts the ellipsis at its start, and
// its text is isolated left to right, so the places keep their order.
const LINE = "flex min-w-0";
const TRAIL = "min-w-0 truncate [direction:rtl]";
const TRAIL_TEXT = "[direction:ltr] [unicode-bidi:isolate]";

/** A trail as one line: its labels a middle dot apart, cut at the start with an ellipsis so the last stands. `className` is the line's text role. Outside the package's exports. */
export function TrailLine(props: {
	trail: readonly string[];
	className?: string;
}) {
	const { trail, className } = props;
	return (
		<p className={cn(LINE, className)}>
			<span className={TRAIL}>
				<span className={TRAIL_TEXT}>
					<PartsLine parts={trail} />
				</span>
			</span>
		</p>
	);
}
