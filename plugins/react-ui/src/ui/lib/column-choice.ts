/** What a table asks of a column to keep the viewer's choice of it. */
export interface Hideable {
	key: string;
	hidden?: boolean;
}

export type ColumnChoice = Readonly<Record<string, boolean>>;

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

/** The viewer's choice as stored text holds it; anything that is not a record of booleans is no choice. */
export function parseColumnChoice(raw: string | null): ColumnChoice {
	try {
		const value: unknown = JSON.parse(raw ?? "null");
		if (typeof value !== "object" || value === null || Array.isArray(value))
			return {};
		return Object.fromEntries(
			Object.entries(value).filter(
				(entry): entry is [string, boolean] => typeof entry[1] === "boolean",
			),
		);
	} catch {
		return {};
	}
}

/** Whether the column at `place` stands: the leading column, the row's name, always does. */
export function columnShown(
	column: Hideable,
	place: number,
	choice: ColumnChoice,
): boolean {
	return place === 0 || (choice[column.key] ?? column.hidden !== true);
}

export function visibleColumns<C extends Hideable>(
	columns: readonly C[],
	choice: ColumnChoice,
): readonly C[] {
	return columns.some((column, place) => !columnShown(column, place, choice))
		? columns.filter((column, place) => columnShown(column, place, choice))
		: columns;
}
