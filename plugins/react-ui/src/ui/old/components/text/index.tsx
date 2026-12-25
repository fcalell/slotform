import { cn } from "@slotform/ui-core/cn";
import type { Run, Runs } from "@slotform/ui-core/descriptors";
import { text } from "@slotform/ui-core/roster/shared";
import type { TextRole } from "@slotform/ui-core/roster/text";
import { isRun, runsOf } from "@slotform/ui-core/runs";
import type { ReactNode } from "react";
import type { Closed } from "../../../lib/closed.ts";
import { RunText } from "../../../lib/code.tsx";
import { InlineAction } from "../../atoms/button/look.ts";

const MEASURE = "max-w-measure";

/** A paragraph of text in a type role. */
export interface TextProps extends Closed {
	/** The type role: a primary line (`body`, the default) or a secondary one (`meta`). */
	kind?: TextRole;
	/** The text (text; wraps): words, links and inline acts (a `Button` inside `Text`, after the caption that asks for it), or runs, where a `{ strong }` run is words at weight 500 and a `{ code }` run a span of code. */
	children?: ReactNode | Run | Runs;
}

const runsGiven = (children: TextProps["children"]): children is Run | Runs =>
	typeof children === "object" &&
	children !== null &&
	(Array.isArray(children) ? children.every(isRun) : isRun(children));

/** A paragraph in the body or meta role; ink and family ride with the role. A run of emphasis inside it is a `{ strong }` run, at weight 500 and never a size change. */
export function Text({ kind, children }: TextProps) {
	return (
		<p className={cn(text({ role: kind ?? "body" }), MEASURE)}>
			{runsGiven(children) ? (
				<RunText runs={runsOf(children)} />
			) : (
				<InlineAction value={true}>{children}</InlineAction>
			)}
		</p>
	);
}
