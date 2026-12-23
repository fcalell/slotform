import {
	boolean,
	index,
	integer,
	jsonb,
	type PgColumn,
	type PgTable,
	type PgTableWithColumns,
	pgTable,
	sql,
	text,
	timestamp,
	uniqueIndex,
} from "@slotform/db/orm/postgres";
import type { Field, TableSpec, Tables } from "./fields.ts";
import type { ColumnOf } from "./typed.ts";

interface Kept {
	text: { dataType: "string"; data: string };
	boolean: { dataType: "boolean"; data: boolean };
	integer: { dataType: "number"; data: number };
	moment: { dataType: "date"; data: Date };
	strings: { dataType: "array"; data: string[] };
	json: { dataType: "json"; data: unknown };
}

export type PostgresTables<D extends Tables> = {
	[T in keyof D]: D[T] extends TableSpec<infer Name, infer Fields>
		? PgTableWithColumns<{
				name: Name;
				schema: undefined;
				dialect: "pg";
				columns: {
					[C in keyof Fields]: PgColumn<ColumnOf<Name, Fields[C], Kept>>;
				};
			}>
		: never;
};

function kept({ kind, column }: Field["spec"]) {
	switch (kind) {
		case "boolean":
			return boolean(column);
		case "moment":
			return timestamp(column, { withTimezone: true, precision: 3 });
		case "integer":
			return integer(column);
		case "strings":
			return text(column).array();
		case "json":
			return jsonb(column);
		case "text":
			return text(column);
	}
}

function columnOf(
	{ spec }: Field,
	tables: Record<string, PgTable>,
): ReturnType<typeof text> {
	let column = kept(spec) as unknown as ReturnType<typeof text>;
	const initial = spec.emptyList ? [] : spec.initial;
	if (initial !== undefined)
		column = column.default(initial as string) as never;
	if (spec.now) column = column.default(sql`now()`) as never;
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
				Reflect.get(tables[target.table] as PgTable, target.column) as PgColumn,
			{ onDelete: target.onDelete },
		) as never;
	return column;
}

/** The PostgreSQL tables of a definition; `referenced` are the tables of other definitions its references name. */
export function postgresTables<D extends Tables>(
	definition: D,
	referenced: Record<string, PgTable> = {},
): PostgresTables<D> {
	const tables = { ...referenced };
	const built: Record<string, PgTable> = {};
	for (const [key, { name, fields, indexes }] of Object.entries(definition)) {
		const table = pgTable(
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
						(field) => columns[field] as PgColumn,
					);
					return (spec.unique ? uniqueIndex : index)(spec.name).on(
						first as PgColumn,
						...rest,
					);
				}),
		);
		tables[key] = table;
		built[key] = table;
	}
	return built as PostgresTables<D>;
}
