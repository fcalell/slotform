import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";

export {
	and,
	asc,
	avg,
	between,
	count,
	countDistinct,
	desc,
	eq,
	exists,
	getTableColumns,
	getTableName,
	getViewName,
	getViewSelectedFields,
	gt,
	gte,
	ilike,
	inArray,
	isNotNull,
	isNull,
	isTable,
	isView,
	like,
	lt,
	lte,
	max,
	min,
	ne,
	not,
	notBetween,
	notExists,
	notIlike,
	notInArray,
	notLike,
	or,
	relations,
	sql,
	sum,
} from "drizzle-orm";

export {
	alias,
	blob,
	check,
	foreignKey,
	getTableConfig,
	getViewConfig,
	index,
	integer,
	numeric,
	primaryKey,
	real,
	sqliteTable,
	sqliteTableCreator,
	text,
	unique,
	uniqueIndex,
} from "drizzle-orm/sqlite-core";

import type { InferInsertModel, SQL } from "drizzle-orm";
import type { TypedQueryBuilder } from "drizzle-orm/query-builders/query-builder";
import {
	sqliteView as drizzleView,
	type ManualViewBuilder,
	QueryBuilder,
	type SQLiteColumnBuilderBase,
	type SQLiteTable,
	type ViewBuilder,
} from "drizzle-orm/sqlite-core";

type ViewBody =
	| SQL
	| TypedQueryBuilder<never>
	| ((qb: QueryBuilder) => TypedQueryBuilder<never>);

export interface ColumnsViewBuilder<
	TName extends string,
	TColumns extends Record<string, SQLiteColumnBuilderBase>,
> {
	existing(): ReturnType<ManualViewBuilder<TName, TColumns>["existing"]>;
	as(body: ViewBody): ReturnType<ManualViewBuilder<TName, TColumns>["as"]>;
}

export function sqliteView<TName extends string>(
	name: TName,
): ViewBuilder<TName>;
export function sqliteView<
	TName extends string,
	TColumns extends Record<string, SQLiteColumnBuilderBase>,
>(name: TName, columns: TColumns): ColumnsViewBuilder<TName, TColumns>;
export function sqliteView(
	name: string,
	columns?: Record<string, SQLiteColumnBuilderBase>,
): unknown {
	if (!columns) return drizzleView(name);
	const builder = drizzleView(name, columns);
	return {
		existing: () => builder.existing(),
		as: (body: ViewBody) => {
			const query =
				typeof body === "function" ? body(new QueryBuilder()) : body;
			const text =
				"inlineParams" in query
					? (query as SQL)
					: (query as TypedQueryBuilder<never>).getSQL();
			return builder.as(text);
		},
	};
}

export type {
	InferInsertModel,
	InferSelectModel,
	Many,
	One,
	Relations,
	SQL,
} from "drizzle-orm";
export type {
	SQLiteColumn,
	SQLiteTable,
	SQLiteTableWithColumns,
} from "drizzle-orm/sqlite-core";

/** The `context.db` of an app over `TSchema` on either dialect, for code outside an operation's handler (a policy, a helper) that takes it. */
export type Database<TSchema extends Record<string, unknown>> =
	BaseSQLiteDatabase<"sync" | "async", unknown, TSchema>;

export interface SeedEntry {
	table: SQLiteTable;
	rows: Array<Record<string, unknown>>;
}

export function seedTable<T extends SQLiteTable>(
	table: T,
	rows: Array<InferInsertModel<T>>,
): SeedEntry {
	return { table, rows: rows as Array<Record<string, unknown>> };
}

export function defineSeed(entries: SeedEntry[]): SeedEntry[] {
	return entries;
}

export type { FtsTable } from "./fts.ts";
export { bm25, ftsQuery, ftsTable, highlight, match } from "./fts.ts";
