import { and, inArray, type SQL } from "drizzle-orm";
import type {
	BaseSQLiteDatabase,
	SQLiteColumn,
	SQLiteSelect,
	SQLiteTable,
} from "drizzle-orm/sqlite-core";
import { refuse } from "../operation.ts";
import {
	clampLimit,
	type Direction,
	type ExcludedColumns,
	type Orderable,
	orderSql,
	type SortInput,
	sortOf,
} from "./cursor.ts";
import { membership } from "./membership.ts";

/** One thing a window orders by: a column or an SQL expression, and the way round. */
export interface WindowOrder {
	column: Orderable;
	direction: Direction;
}

export interface WindowOptions<C = object, K extends string = string> {
	where?: SQL;
	limit?: number;
	/** The default order: one column or expression, or several in precedence. `id` follows in the first one's direction. */
	orderBy: WindowOrder | readonly WindowOrder[];
	/** The caller's order, a procedure's `input.sort`: it replaces `orderBy` with what `sorts` maps its key to, so a Table's header sort reaches the query. */
	sort?: SortInput<K> | undefined;
	/** What each sort key orders by: a column, or an expression (`sql\`${tasks.title} collate nocase\``). A key not named here sorts by the column of `idColumn`'s table of that name. */
	sorts?: Partial<Record<K, Orderable>>;
	idColumn: SQLiteColumn;
	columns?: C;
	/** The page's first row, a procedure's `input.offset`. */
	offset?: number;
	/** The database: `context.db`. */
	db: BaseSQLiteDatabase<"sync" | "async", unknown, Record<string, unknown>>;
	/** Joins the query selects the ids from (it starts at `idColumn`'s table), so `where` and the order may name a joined table: `(query) => query.innerJoin(taskSearch, eq(taskSearch.rowid, tasks.seq))`. */
	join?: (query: SQLiteSelect) => SQLiteSelect;
}

export interface WindowResult<T> {
	data: T[];
	/** Every row the filter matches: the scroller's length. */
	total: number;
	/** The membership of every row the filter matches, which a query selection over this read carries to the mutation that acts on it. */
	membership: string;
	offset: number;
}

interface QueryBuilder<T, C> {
	findMany(config: {
		columns?: C;
		where?: SQL;
		limit?: number;
		offset?: number;
		orderBy?: SQL[];
	}): Promise<T[]>;
}

const BATCH = 90;

function orders<K extends string>(
	options: WindowOptions<object, K>,
): WindowOrder[] {
	const { sort, idColumn } = options;
	if (sort) {
		const found = sortOf(sort.column, options.sorts, idColumn);
		if (!found) {
			throw refuse(`Cannot sort by ${sort.column}`, { reason: "invalid" });
		}
		return [{ column: found, direction: sort.direction }];
	}
	return Array.isArray(options.orderBy)
		? [...options.orderBy]
		: [options.orderBy as WindowOrder];
}

/** The distinct ids of the rows `where` matches, from `idColumn`'s table and its joins, as a select a caller may order and page. */
export function matching(
	options: Pick<WindowOptions, "db" | "idColumn" | "join">,
	where: SQL | undefined,
): SQLiteSelect {
	const { db, idColumn, join } = options;
	const query = db
		.selectDistinct({ id: idColumn })
		.from(idColumn.table as SQLiteTable)
		.$dynamic() as SQLiteSelect;
	return (join ? join(query) : query).where(where);
}

/** The answer of a `paginated: "window"` procedure: one page at `offset` and the filter's total, both from the one `where`, in the order `orderBy` (or the caller's `sort`) gives, then `id`. */
export async function paginateWindow<
	T extends { id: string },
	const C extends ExcludedColumns<T> = object,
	K extends string = string,
>(
	queryBuilder: QueryBuilder<T, NoInfer<C>>,
	options: WindowOptions<C, K>,
): Promise<WindowResult<Omit<T, keyof C>>> {
	const limit = clampLimit(options.limit);
	const offset = Math.max(0, Math.trunc(options.offset ?? 0));
	const { idColumn, where, db, join } = options;
	const orderBy = orderSql(
		orders(options as WindowOptions<object, K>),
		idColumn,
	);
	const columns = options.columns ? { columns: options.columns } : {};

	const source = (filter: SQL | undefined = where) =>
		matching({ db, idColumn, join }, filter);
	const members = async () => {
		const every = (await source()) as { id: string }[];
		return {
			total: every.length,
			membership: await membership(every.map((row) => row.id)),
		};
	};

	if (offset === 0 && !join) {
		const [data, set] = await Promise.all([
			queryBuilder.findMany({ ...columns, where, limit, orderBy }),
			members(),
		]);
		return { data: data as Omit<T, keyof C>[], ...set, offset };
	}

	const [ids, set] = await Promise.all([
		(async () =>
			(
				(await source()
					.orderBy(...orderBy)
					.limit(limit)
					.offset(offset)) as { id: string }[]
			).map((row) => row.id))(),
		members(),
	]);
	if (ids.length === 0) return { data: [], ...set, offset };
	const batches: string[][] = [];
	for (let at = 0; at < ids.length; at += BATCH) {
		batches.push(ids.slice(at, at + BATCH));
	}
	const rows = (
		await Promise.all(
			batches.map((batch) =>
				queryBuilder.findMany({
					...columns,
					where: inArray(
						idColumn,
						source(and(where, inArray(idColumn, batch))),
					),
				}),
			),
		)
	).flat();
	const byId = new Map(rows.map((row) => [row.id, row]));
	const data = ids.flatMap((id) => {
		const row = byId.get(id);
		return row ? [row] : [];
	});
	return { data: data as Omit<T, keyof C>[], ...set, offset };
}
