import { cn } from "@slotform/ui-core/cn";
import { CARD_CLIPS, CARD_ROWS } from "@slotform/ui-core/roster/shared";
import type { ReactNode, RefObject } from "react";

export const DIVIDER =
	"[&>:not(:last-child)]:relative [&>:not(:last-child)]:after:absolute [&>:not(:last-child)]:after:inset-x-0 [&>:not(:last-child)]:after:bottom-0 [&>:not(:last-child)]:after:h-px [&>:not(:last-child)]:after:bg-edge";

export const SHEET_CARD = cn(CARD_ROWS, CARD_CLIPS, "shrink-0", DIVIDER);

export const TREE_DIVIDER =
	"[&>:not(:last-child)]:relative [&>:not(:last-child)]:after:absolute [&>:not(:last-child)]:after:end-0 [&>:not(:last-child)]:after:start-[calc(min(var(--rule-depth,0),1)*(var(--spacing-pad)-var(--spacing-hairline))+var(--rule-depth,0)*var(--spacing-stack))] [&>:not(:last-child)]:after:bottom-0 [&>:not(:last-child)]:after:h-px [&>:not(:last-child)]:after:bg-edge";

/** The hairline card every Section's rows stand on: the box its entries window in when they are many. Outside the package's exports. */
export function SheetCard(props: {
	box?: RefObject<HTMLDivElement | null>;
	children: ReactNode;
}) {
	return (
		<div ref={props.box} className={SHEET_CARD}>
			{props.children}
		</div>
	);
}
