import {
	createContext,
	type ReactNode,
	useState,
	useSyncExternalStore,
} from "react";
import { openSheets, type SheetEntry } from "../sheets.ts";

/** The opened sheet a subtree stands in, which the platform's sheet outlet provides: its id in the queue (an act's `close` closes it), whether it is open or leaving, and the sheet opened after it, drawn inside it. */
export const OpenedSheet = createContext<
	{ id: number; open: boolean; nested: ReactNode } | undefined
>(undefined);

/** A sheet the outlet draws: an open one, or the last one closed while it leaves (`open: false`). */
export interface DrawnSheet extends SheetEntry {
	open: boolean;
}

/** The sheets to draw, in the order they opened: the open ones, then the last one closed, drawn closed so it leaves on its own motion, until a later one opens. */
export function useDrawnSheets(): DrawnSheet[] {
	const open = useSyncExternalStore(openSheets.subscribe, openSheets.get);
	const [seen, setSeen] = useState<{
		open: SheetEntry[];
		leaving?: SheetEntry;
	}>({ open });
	if (seen.open !== open)
		setSeen({
			open,
			leaving:
				seen.open.findLast((entry) => !open.includes(entry)) ?? seen.leaving,
		});
	const top = open.at(-1)?.id ?? 0;
	const drawn = open.map((entry) => ({ ...entry, open: true }));
	return seen.leaving && seen.leaving.id > top
		? [...drawn, { ...seen.leaving, open: false }]
		: drawn;
}
