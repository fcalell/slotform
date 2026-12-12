import { cn } from "@slotform/ui-core/cn";
import { META_TAIL } from "@slotform/ui-core/runs";
import { Fragment, type ReactNode } from "react";

/** Parts a middle dot apart as one text, the dot after a part and outside its box, so a line breaks after a dot. */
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
