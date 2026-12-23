import type { AnyColumn, AnyTable } from "@slotform/db/orm";
import type { Field, Kind, TableSpec, Tables } from "./fields.ts";

type Requires<F> = F extends Field<Kind, infer R, boolean, boolean> ? R : never;

/** The tables of a definition as code that serves every database reads them: named, with their columns. */
export type AnyTables<D extends Tables> = {
	[T in keyof D]: D[T] extends TableSpec<infer Name, infer Fields>
		? AnyTable<{ name: Name }> & {
				[C in keyof Fields]: AnyColumn<{
					tableName: Name;
					notNull: Requires<Fields[C]>;
				}>;
			}
		: never;
};

/** What a drizzle column of a field declares, whichever database keeps it; `Kept` is how the dialect stores each kind. */
export type ColumnOf<
	TTable extends string,
	F,
	Kept extends Record<Kind, { dataType: string; data: unknown }>,
> =
	F extends Field<infer K, infer Required, infer Default, infer Key>
		? {
				name: string;
				tableName: TTable;
				columnType: string;
				driverParam: unknown;
				notNull: Required;
				hasDefault: Default;
				isPrimaryKey: Key;
				isAutoincrement: false;
				hasRuntimeDefault: false;
				enumValues: undefined;
				baseColumn: never;
				identity: undefined;
				generated: undefined;
			} & Kept[K]
		: never;
