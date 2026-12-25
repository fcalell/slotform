import { COLUMNS } from "@slotform/ui-core/roster/columns";
import type { ReactNode } from "react";
import type { Closed } from "../../../lib/closed.ts";

/** Sections two to a row. */
export interface ColumnsProps extends Closed {
	/** The sections, one Section each. */
	children?: ReactNode;
}

/** The children two to a row from the Pane's desktop width, an odd last one across both, stacked in order below it. */
export function Columns({ children }: ColumnsProps) {
	return <div className={COLUMNS}>{children}</div>;
}
