import type { SavedChoices } from "./saved.ts";

/** What a table asks of a column to keep the viewer's choice of it. */
export interface Hideable {
	key: string;
	hidden?: boolean;
}

/** Where a table keeps the viewer's columns: its name, so it stays put as the viewer opens a record under it and when a column is added; a table the app has not given a name is keyed by its columns' keys, sorted, so it still has its own. */
export function columnsKey(
	columns: readonly Pick<Hideable, "key">[],
	label: string | undefined,
): string {
	if (label !== undefined) return `slotform.table.columns:${label}`;
	let hash = 5381;
	for (const char of columns
		.map((column) => column.key)
		.sort()
		.join(","))
		hash = (hash * 33) ^ char.charCodeAt(0);
	return `slotform.table.columns:#${(hash >>> 0).toString(36)}`;
}

function columnShown(
	column: Hideable,
	place: number,
	choice: SavedChoices,
): boolean {
	return place === 0 || (choice[column.key] ?? column.hidden !== true);
}

export function visibleColumns<C extends Hideable>(
	columns: readonly C[],
	choice: SavedChoices,
): readonly C[] {
	return columns.some((column, place) => !columnShown(column, place, choice))
		? columns.filter((column, place) => columnShown(column, place, choice))
		: columns;
}
