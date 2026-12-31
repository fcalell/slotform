import type { SchemaDrops, SqliteSnapshot } from "../sqlite/snapshot.ts";

const REMOVES_ON_DELETE = new Set(["CASCADE", "SET NULL", "SET DEFAULT"]);

interface DeleteAction {
	table: string;
	columns: string[];
	parent: string;
	action: string;
}

export function deleteActions(
	held: SqliteSnapshot,
	rebuilt: ReadonlySet<string>,
	drops: SchemaDrops,
): DeleteAction[] {
	const dropped = new Set(drops.tables);
	const removed = new Set([...rebuilt, ...drops.tables]);
	return Object.entries(held.tables).flatMap(([table, def]) =>
		dropped.has(table)
			? []
			: Object.values(def.foreignKeys).flatMap((fk) => {
					const action = (fk.onDelete ?? "no action").toUpperCase();
					return removed.has(fk.tableTo) && REMOVES_ON_DELETE.has(action)
						? [{ table, columns: fk.columnsFrom, parent: fk.tableTo, action }]
						: [];
				}),
	);
}

export const describeAction = (a: DeleteAction): string =>
	`"${a.table}" references "${a.parent}" ON DELETE ${a.action}, and the change replaces or drops "${a.parent}"`;

export const D1_ACTIONS =
	"D1 keeps foreign keys enforced while it replaces a table, so dropping the old table runs these actions on the referencing rows.";

export function warningsFor(
	prev: SqliteSnapshot,
	rebuilt: ReadonlySet<string>,
	drops: SchemaDrops,
): string[] {
	const actions = deleteActions(prev, rebuilt, drops);
	return actions.length === 0
		? []
		: [
				...actions.map((a) => `  - ${describeAction(a)}`),
				D1_ACTIONS,
				"Generate it only for tables that hold no rows yet, or add a custom migration before it that copies them out and one after it that restores them.",
			];
}
