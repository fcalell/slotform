import {
	index,
	integer,
	type SQLiteColumn,
	type SQLiteTable,
	type SQLiteTableWithColumns,
	sql,
	sqliteTable,
	text,
	uniqueIndex,
} from "@slotform/db/orm";
import type { Field, TableSpec, Tables } from "./fields.ts";
import type { ColumnOf } from "./typed.ts";

interface Kept {
	text: { dataType: "string"; data: string };
	boolean: { dataType: "boolean"; data: boolean };
	integer: { dataType: "number"; data: number };
	moment: { dataType: "date"; data: Date };
	strings: { dataType: "string"; data: string };
	json: { dataType: "string"; data: string };
}

export type SqliteTables<D extends Tables> = {
	[T in keyof D]: D[T] extends TableSpec<infer Name, infer Fields>
		? SQLiteTableWithColumns<{
				name: Name;
				schema: undefined;
				dialect: "sqlite";
				columns: {
					[C in keyof Fields]: SQLiteColumn<ColumnOf<Name, Fields[C], Kept>>;
				};
			}>
		: never;
};

const NOW = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;

function kept({ kind, column }: Field["spec"]) {
	switch (kind) {
		case "boolean":
			return integer(column, { mode: "boolean" });
		case "moment":
			return integer(column, { mode: "timestamp_ms" });
		case "integer":
			return integer(column);
		default:
			return text(column);
	}
}

function columnOf(
	{ spec }: Field,
	tables: Record<string, SQLiteTable>,
): ReturnType<typeof text> {
	let column = kept(spec) as unknown as ReturnType<typeof text>;
	const initial = spec.emptyList ? "[]" : spec.initial;
	if (initial !== undefined)
		column = column.default(initial as string) as never;
	if (spec.now) column = column.default(NOW) as never;
	if (spec.touched)
		column = column.$onUpdate(() => new Date() as never) as never;
	if (spec.generated) column = column.$defaultFn(spec.generated) as never;
	if (spec.key) column = column.primaryKey() as never;
	if (spec.required) column = column.notNull() as never;
	if (spec.unique) column = column.unique() as never;
	const target = spec.references;
	if (target)
		column = column.references(
			() =>
				Reflect.get(
					tables[target.table] as SQLiteTable,
					target.column,
				) as SQLiteColumn,
			{ onDelete: target.onDelete },
		) as never;
	return column;
}

/** The SQLite tables of a definition; `referenced` are the tables of other definitions its references name. */
export function sqliteTables<D extends Tables>(
	definition: D,
	referenced: Record<string, SQLiteTable> = {},
): SqliteTables<D> {
	const tables = { ...referenced };
	const built: Record<string, SQLiteTable> = {};
	for (const [key, { name, fields, indexes }] of Object.entries(definition)) {
		const table = sqliteTable(
			name,
			Object.fromEntries(
				Object.entries(fields).map(([field, spec]) => [
					field,
					columnOf(spec, tables),
				]),
			),
			(columns) =>
				indexes.map((spec) => {
					const [first, ...rest] = spec.fields.map(
						(field) => columns[field] as SQLiteColumn,
					);
					return (spec.unique ? uniqueIndex : index)(spec.name).on(
						first as SQLiteColumn,
						...rest,
					);
				}),
		);
		tables[key] = table;
		built[key] = table;
	}
	return built as SqliteTables<D>;
}
