import type { SQL } from "drizzle-orm";
import {
	clampLimit,
	type ExcludedColumns,
	ordersOf,
	type QueryBuilder,
	type SortInput,
} from "./cursor.ts";
import {
	type Orderable,
	type OrderBy,
	orderSql,
	pageOfIds,
	type Source,
	type SqlColumn,
	stillAmong,
	totalOf,
} from "./sql.ts";

/** One thing a window orders by: a column or an SQL expression, and the way round. */
export type WindowOrder = OrderBy;

export interface WindowOptions<
	C = object,
	K extends string = string,
	I extends SqlColumn = SqlColumn,
> extends Source<I> {
	where?: SQL;
	limit?: number;
	/** The default order: one column or expression, or several in precedence. `id` follows in the first one's direction. */
	orderBy: WindowOrder | readonly WindowOrder[];
	/** The caller's order, a procedure's `input.sort`: it replaces `orderBy` with what `sorts` maps its key to, so a Table's header sort reaches the query. */
	sort?: SortInput<K> | undefined;
	/** What each sort key orders by: a column, or an expression (`sql\`${tasks.title} collate nocase\``). A key not named here sorts by the column of `idColumn`'s table of that name. */
	sorts?: Partial<Record<K, Orderable>>;
	columns?: C;
	/** The page's first row, a procedure's `input.offset`. */
	offset?: number;
}

export interface WindowResult<T> {
	data: T[];
	/** Every row the filter matches: the scroller's length. */
	total: number;
	offset: number;
}

/** The answer of a `paginated: "window"` procedure: one page at `offset` and the filter's total, both from the one `where`, in the order `orderBy` (or the caller's `sort`) gives, then `id`. */
export async function paginateWindow<
	T extends { id: string },
	const C extends ExcludedColumns<T> = object,
	K extends string = string,
	I extends SqlColumn = SqlColumn,
>(
	queryBuilder: QueryBuilder<T, NoInfer<C>>,
	options: WindowOptions<C, K, I>,
): Promise<WindowResult<Omit<T, keyof C>>> {
	const limit = clampLimit(options.limit);
	const offset = Math.max(0, Math.trunc(options.offset ?? 0));
	const { idColumn, where, join } = options;
	const orders = ordersOf<Orderable>(options);
	const columns = options.columns ? { columns: options.columns } : {};
	const source = { db: options.db, idColumn, join } as unknown as Source;

	const page = async (): Promise<T[]> => {
		if (offset === 0 && !join) {
			return queryBuilder.findMany({
				...columns,
				where,
				limit,
				orderBy: orderSql(orders, idColumn),
			});
		}
		const ids = await pageOfIds(source, where, orders, { limit, offset });
		if (ids.length === 0) return [];
		const rows = await queryBuilder.findMany({
			...columns,
			where: stillAmong(source, ids, where),
		});
		const byId = new Map(rows.map((row) => [row.id, row]));
		return ids.flatMap((id) => {
			const row = byId.get(id);
			return row ? [row] : [];
		});
	};

	const [data, counted] = await Promise.all([page(), totalOf(source, where)]);
	const [{ total } = { total: 0 }] = counted as { total: number }[];
	return { data: data as Omit<T, keyof C>[], total, offset };
}
