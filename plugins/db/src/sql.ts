import type { Direction } from "@slotform/api/lib/cursor";
import {
	and,
	asc,
	count,
	countDistinct,
	desc,
	is,
	SQL,
	sql,
} from "drizzle-orm";
import {
	PgColumn,
	type PgDatabase,
	type PgQueryResultHKT,
	type PgSelect,
} from "drizzle-orm/pg-core";
import type {
	BaseSQLiteDatabase,
	SQLiteColumn,
	SQLiteSelect,
	SQLiteTable,
} from "drizzle-orm/sqlite-core";

/** A column of either dialect; the SQL a helper writes follows from the column it is given. */
export type SqlColumn = PgColumn | SQLiteColumn;

type SqliteDatabase = BaseSQLiteDatabase<
	"sync" | "async",
	unknown,
	Record<string, unknown>
>;

/** The database, or transaction, of a column's dialect. */
export type DatabaseOf<I extends SqlColumn> = I extends PgColumn
	? PgDatabase<PgQueryResultHKT, Record<string, unknown>>
	: SqliteDatabase;

/** A select of a column's dialect that `join` adds its joins to. */
export type SelectOf<I extends SqlColumn> = I extends PgColumn
	? PgSelect
	: SQLiteSelect;

/** What a sort key orders by: a column, or for a window an SQL expression (`sql\`${tasks.title} collate nocase\``, `bm25(...)`). */
export type Orderable = SqlColumn | SQL;

export interface OrderBy<C extends Orderable = Orderable> {
	column: C;
	direction: Direction;
}

/** Where a list's rows are: the table of `idColumn`, with the joins its `where` and order name. */
export interface Source<I extends SqlColumn = SqlColumn> {
	/** The table's unique key, the last key of every order. */
	idColumn: I;
	/** The database, or the transaction a write runs in. */
	db: DatabaseOf<I>;
	/** Joins the query selects the ids from (it starts at `idColumn`'s table), so `where` and the order may name a joined table: `(query) => query.innerJoin(taskSearch, eq(taskSearch.rowid, tasks.seq))`. */
	join?: (query: SelectOf<I>) => SelectOf<I>;
}

export function isPg(column: SqlColumn): column is PgColumn {
	return is(column, PgColumn);
}

/** An order made total: its keys up to the unique one, which follows in the first one's direction when none names it. */
export function totalOrder<C extends Orderable>(
	orders: readonly OrderBy<C>[],
	idColumn: SqlColumn & C,
): OrderBy<C>[] {
	const at = orders.findIndex(({ column }) => column === idColumn);
	return at >= 0
		? orders.slice(0, at + 1)
		: [
				...orders,
				{ column: idColumn, direction: orders[0]?.direction ?? "asc" },
			];
}

function neverNull(column: Orderable, idColumn: SqlColumn): boolean {
	return !is(column, SQL) && column.table === idColumn.table && column.notNull;
}

/** A total order in SQL: empty values last either way, on both dialects. */
export function orderSql(
	orders: readonly OrderBy[],
	idColumn: SqlColumn,
): SQL[] {
	return totalOrder(orders, idColumn).map(({ column, direction }) => {
		const ordered = direction === "desc" ? desc(column) : asc(column);
		return column === idColumn || neverNull(column, idColumn)
			? ordered
			: sql`${ordered} nulls last`;
	});
}

/** The ids as a one-column select, bound as one value whatever their number. An id the column's type cannot hold names no row. */
export function idList(idColumn: SqlColumn, ids: readonly string[]): SQL {
	const json = JSON.stringify(ids);
	if (!isPg(idColumn)) return sql`(select value from json_each(${json}))`;
	const type = idColumn.getSQLType();
	return sql`(select value::${sql.raw(type)} from json_array_elements_text(${json}::json) as value where pg_input_is_valid(value, ${sql.raw(`'${type.replaceAll("'", "''")}'`)}))`;
}

type Fields = Record<string, SqlColumn | SQL | SQL.Aliased>;

function database(source: Source): SqliteDatabase {
	return source.db as unknown as SqliteDatabase;
}

/** The rows of a source `where` matches, once per joined row, as a select a caller may order, page and lock. */
export function rowsOf(
	source: Source,
	fields: Fields,
	where: SQL | undefined,
): SQLiteSelect {
	const query = database(source)
		.select(fields as Record<string, SQL>)
		.from(source.idColumn.table as unknown as SQLiteTable)
		.$dynamic() as unknown as SQLiteSelect;
	const join = source.join as
		| ((query: SQLiteSelect) => SQLiteSelect)
		| undefined;
	return (join ? join(query) : query).where(where);
}

/** How many rows of a source `where` matches, each counted once. */
export function totalOf(source: Source, where: SQL | undefined): SQLiteSelect {
	return rowsOf(
		source,
		{ total: source.join ? countDistinct(source.idColumn) : count() },
		where,
	);
}

/** One page of the ids `where` matches, each once, at its first place in the order. */
export async function pageOfIds(
	source: Source,
	where: SQL | undefined,
	orders: readonly OrderBy[],
	page: { limit: number; offset: number },
): Promise<string[]> {
	const { idColumn } = source;
	const orderBy = orderSql(orders, idColumn);
	const id = sql<string>`${idColumn}`.as("id");
	if (!source.join) {
		const rows = await rowsOf(source, { id }, where)
			.orderBy(...orderBy)
			.limit(page.limit)
			.offset(page.offset);
		return (rows as { id: string }[]).map((row) => row.id);
	}
	const ranked = rowsOf(
		source,
		{
			id,
			place:
				sql<number>`row_number() over (order by ${sql.join(orderBy, sql`, `)})`.as(
					"place",
				),
		},
		where,
	).as("ranked") as unknown as { id: SQL.Aliased; place: SQL.Aliased };
	const rows = await database(source)
		.select({ id: ranked.id })
		.from(ranked as never)
		.groupBy(sql`${ranked.id}`)
		.orderBy(sql`min(${ranked.place})`)
		.limit(page.limit)
		.offset(page.offset);
	return (rows as { id: string }[]).map((row) => row.id);
}

/** The condition of a row being one of `ids` and still among the rows `where` matches. */
export function stillAmong(
	source: Source,
	ids: readonly string[],
	where: SQL | undefined,
): SQL {
	const { idColumn } = source;
	const named = sql`${idColumn} in ${idList(idColumn, ids)}`;
	return sql`${idColumn} in ${rowsOf(source, { id: idColumn }, and(where, named))}`;
}
