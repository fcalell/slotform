import { cn } from "@slotform/ui-core/cn";
import { type ColumnsFit, columns } from "@slotform/ui-core/roster/columns";
import { type ReactNode, use } from "react";
import type { Closed } from "../../lib/closed.ts";
import { PageTitle } from "../../lib/container.ts";

const BOARD =
	"flex items-start overflow-x-auto -mx-page *:w-(--container-column) *:max-w-full *:shrink-0 focus-visible:-outline-offset-2";
const HALF =
	"flex flex-col page-desktop:flex-row page-desktop:items-start page-desktop:*:grow page-desktop:*:basis-0";

/** Sections side by side: a board's columns scrolling sideways, or two to a row. */
export interface ColumnsProps extends Closed {
	/** `board` (the default): each section at the column width, the row scrolling sideways. `half`: two to a row filling the body from the Pane's desktop width, stacking in order below it. */
	fit?: ColumnsFit;
	/** The sections, one Section each. */
	children?: ReactNode;
}

/** At `board`, each child in a column at its width, the row scrolling sideways from the page inset. At `half`, the children two to a row filling the body from the desktop width, stacked below it. */
export function Columns({ fit, children }: ColumnsProps) {
	const title = use(PageTitle);
	if (fit === "half")
		return <div className={cn(columns({ fit }), HALF)}>{children}</div>;
	return (
		// biome-ignore lint/a11y/useSemanticElements: a scrolling row of sections, not a form's controls
		<div
			data-wide=""
			role="group"
			aria-labelledby={title}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region takes a tab stop (axe scrollable-region-focusable)
			tabIndex={0}
			className={cn(columns({ fit }), BOARD)}
		>
			{children}
		</div>
	);
}
