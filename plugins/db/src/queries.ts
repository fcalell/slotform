import type {
	Chosen,
	Member,
	MemberSource,
	VersionedMember,
} from "@slotform/api/lib/chosen";
import {
	clampLimit,
	decodeCursor,
	encodeCursor,
	type PaginatedResult,
	type SortInput,
} from "@slotform/api/lib/cursor";
import type { WindowResult } from "@slotform/api/lib/window";
import { RefusalError, refuse } from "@slotform/api/operation";
import {
	and,
	eq,
	getTableColumns,
	gt,
	gte,
	is,
	isNull,
	lt,
	lte,
	or,
	SQL,
	sql,
} from "drizzle-orm";
import { PgTransaction } from "drizzle-orm/pg-core";
import {
	idList,
	isPg,
	type Orderable,
	type OrderBy,
	orderSql,
	pageOfIds,
	rowsOf,
	type Source,
	type SqlColumn,
	stillAmong,
	totalOf,
	totalOrder,
} from "./sql.ts";

export type { Orderable, SqlColumn } from "./sql.ts";

/** One column a page orders by. */
export type Order = OrderBy<SqlColumn>;

/** The sort key to ordering map a procedure names, for a key that is not a column of the table or orders by an expression. */
export type Sorts<K extends string = string, V = SqlColumn> = Record<K, V>;

/** Drizzle's relational `columns`, narrowed to exclusion so `id` stays. */
export type ExcludedColumns<T> = {
	[K in Exclude<keyof T, "id">]?: false;
};

export interface PageOptions<C = object, K extends string = string> {
	where?: SQL;
	limit?: number;
	/** The default order: one column, or several in precedence. `id` follows in the first one's direction. */
	orderBy: Order | readonly Order[];
	/** The caller's order, a procedure's `input.sort`: it replaces `orderBy` with the ordering `sorts` maps its key to (else the column of `idColumn`'s table it names), so a Table's header sort reaches the query. */
	sort?: SortInput<K> | undefined;
	/** The ordering each sort key stands for, where a key is not a column's name. */
	sorts?: Partial<Sorts<K>>;
	/** The table's unique key, the last key of the order. Its dialect is the page's. */
	idColumn: SqlColumn;
	columns?: C;
}

export interface PaginateOptions<C = object, K extends string = string>
	extends PageOptions<C, K> {
	cursor?: string;
}

/** Drizzle's relational query of one table (`db.query.projects`), of either dialect. */
export interface QueryBuilder<T, C> {
	findMany(config: {
		columns?: C;
		where?: SQL;
		limit?: number;
		offset?: number;
		orderBy?: SQL[];
	}): PromiseLike<T[]>;
}

/** What the caller's `sort` names, else `orderBy`. */
export function ordersOf<V extends Orderable>(options: {
	orderBy: OrderBy<V> | readonly OrderBy<V>[];
	sort?: SortInput | undefined;
	sorts?: Readonly<Partial<Record<string, V>>> | undefined;
	idColumn: SqlColumn;
}): OrderBy<V>[] {
	const { sort, sorts, idColumn, orderBy } = options;
	if (!sort)
		return Array.isArray(orderBy) ? [...orderBy] : [orderBy as OrderBy<V>];
	const columns = getTableColumns(idColumn.table);
	const column =
		sorts !== undefined && Object.hasOwn(sorts, sort.column)
			? sorts[sort.column]
			: Object.hasOwn(columns, sort.column)
				? (columns[sort.column] as unknown as V)
				: undefined;
	if (!column) {
		throw refuse(`Cannot sort by ${sort.column}`, { reason: "invalid" });
	}
	return [{ column, direction: sort.direction }];
}

type Extras = Record<string, SQL.Aliased>;

function storedValue(column: SqlColumn, at: number): Extras {
	if (isPg(column)) {
		return { [`v${at}`]: sql`${column}::text`.as(`v${at}`) };
	}
	return {
		[`v${at}`]:
			sql`case typeof(${column}) when 'integer' then cast(${column} as text) else ${column} end`.as(
				`v${at}`,
			),
		[`t${at}`]: sql`typeof(${column})`.as(`t${at}`),
	};
}

interface Step extends Order {
	value: SQL | null;
}

function stepsAt(
	orders: readonly Order[],
	anchor: Readonly<Record<string, unknown>>,
): Step[] {
	return orders.map((order, at) => {
		const value = anchor[`v${at}`] ?? null;
		return {
			...order,
			value:
				value === null
					? null
					: anchor[`t${at}`] === "integer"
						? sql`cast(${value} as integer)`
						: sql`${value}`,
		};
	});
}

function segments(steps: readonly Step[]): SQL[] {
	const equal = steps.map((step) =>
		step.value === null ? isNull(step.column) : eq(step.column, step.value),
	);
	const found: SQL[] = [];
	let branches: SQL[] = [];
	let bound: SQL | undefined;
	for (const [at, step] of [...steps.entries()].reverse()) {
		if (step.value === null) continue;
		const [past, from] = step.direction === "desc" ? [lt, lte] : [gt, gte];
		branches.unshift(
			and(...equal.slice(0, at), past(step.column, step.value)) as SQL,
		);
		bound = from(step.column, step.value);
		if (step.column.notNull) continue;
		found.push(
			and(bound, or(...branches)) as SQL,
			and(...equal.slice(0, at), isNull(step.column)) as SQL,
		);
		branches = [];
	}
	if (branches.length > 0) found.push(and(bound, or(...branches)) as SQL);
	return found;
}

async function after(
	queryBuilder: QueryBuilder<{ id: string }, never>,
	where: SQL | undefined,
	orders: readonly Order[],
	idColumn: SqlColumn,
	id: string,
): Promise<SQL[]> {
	const extras: Extras = {};
	for (const [at, { column }] of orders.entries()) {
		Object.assign(extras, storedValue(column, at));
	}
	const [anchor] = await queryBuilder.findMany({
		columns: { id: true } as never,
		extras,
		where: and(where, sql`${idColumn} in ${idList(idColumn, [id])}`),
		limit: 1,
	} as Parameters<typeof queryBuilder.findMany>[0]);
	if (!anchor) {
		throw new RefusalError({
			reason: "stale",
			message: "The list changed; read it again from the start",
			issues: [],
		});
	}
	return segments(stepsAt(orders, anchor as Record<string, unknown>));
}

/** Read a page from a filtered table, continuing after the row named by the cursor. */
export async function paginate<
	T extends { id: string },
	const C extends ExcludedColumns<T> = object,
	K extends string = string,
>(
	queryBuilder: QueryBuilder<T, NoInfer<C>>,
	options: PaginateOptions<C, K>,
): Promise<PaginatedResult<Omit<T, keyof C>>> {
	const limit = clampLimit(options.limit);
	const { idColumn, columns, where } = options;
	const orders = totalOrder(ordersOf<SqlColumn>(options), idColumn);
	for (const { column } of orders) {
		if (is(column, SQL)) {
			throw refuse("Cannot sort a cursor list by an expression", {
				reason: "invalid",
			});
		}
		if (column.table !== idColumn.table) {
			throw new Error(
				`paginate: the order column ${column.name} is not a column of the table of ${idColumn.name}`,
			);
		}
	}

	const reads = options.cursor
		? await after(
				queryBuilder as unknown as QueryBuilder<{ id: string }, never>,
				where,
				orders,
				idColumn,
				decodeCursor(options.cursor),
			)
		: [undefined];
	const orderBy = orderSql(orders, idColumn);
	const rows: T[] = [];
	for (const segment of reads) {
		if (rows.length > limit) break;
		rows.push(
			...(await queryBuilder.findMany({
				...(columns ? { columns } : {}),
				where: and(where, segment),
				limit: limit + 1 - rows.length,
				orderBy,
			})),
		);
	}

	const hasMore = rows.length > limit;
	const data = hasMore ? rows.slice(0, -1) : rows;
	const last = data[data.length - 1];

	return {
		data: data as Omit<T, keyof C>[],
		nextCursor: hasMore && last ? encodeCursor(last.id) : null,
	};
}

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

export interface SqlMembersOptions<
	Q,
	I extends SqlColumn = SqlColumn,
	R extends SqlColumn | undefined = undefined,
> extends Source<I> {
	/** The where clause of the read's query, the one its list procedure builds from the same input. */
	where: (query: Q) => SQL | undefined;
	/** The rows the caller may act on now, whatever the selection names: the scope and access condition the list procedure adds to its query (`eq(tasks.ownerId, context.session.user.id)`). */
	permitted: SQL;
	/** The column of the table a versioned record keeps its revision in. */
	revision?: R;
}

export interface SqlMembers<Q, M extends Member = Member>
	extends MemberSource<Q, M> {
	/** The condition a write over every chosen member carries: the row is one of them, and in this same statement each reviewed row is still there, permitted and at its revision, and the query matches no other. The write touches every member or none: `delete(tasks).where(source.unchanged(chosen)).returning({ id: tasks.id })`. */
	unchanged(chosen: Chosen<Q, M>): SQL;
}

type MemberAt<R> = R extends SqlColumn ? VersionedMember : Member;

/** A `MemberSource` over a table: the rows its list procedure's `where` and `permitted` match, through the same joins. On PostgreSQL a mutation passes its transaction as `db`, and the members stay locked until it ends. */
export function sqlMembers<
	Q,
	I extends SqlColumn = SqlColumn,
	R extends SqlColumn | undefined = undefined,
>(options: SqlMembersOptions<Q, I, R>): SqlMembers<Q, MemberAt<R>> {
	const { idColumn, permitted } = options;
	const source = {
		db: options.db,
		idColumn,
		join: options.join,
	} as unknown as Source;
	const versioned: SqlColumn | undefined = options.revision;
	const revision = versioned
		? isPg(versioned)
			? sql<string>`${versioned}::text`
			: sql<string>`cast(${versioned} as text)`
		: sql<null>`null`;
	const named = (ids: readonly string[]) =>
		sql`${idColumn} in ${idList(idColumn, ids)}`;

	const read = async (
		where: SQL | undefined,
		hold: boolean,
	): Promise<MemberAt<R>[]> => {
		let query = rowsOf(
			source,
			{ id: idColumn, revision: revision.as("revision") },
			and(permitted, where),
		).orderBy(sql`${idColumn}`);
		if (hold && isPg(idColumn)) {
			if (!is(options.db, PgTransaction)) {
				throw new Error(
					"sqlMembers: choose the members of a write inside its transaction: db.transaction((tx) => chosen(selection, sqlMembers({ db: tx, ... })))",
				);
			}
			query = (
				query as unknown as {
					for(strength: "update", config: { of: unknown }): typeof query;
				}
			).for("update", { of: idColumn.table });
		}
		const rows = (await query) as MemberAt<R>[];
		return [...new Map(rows.map((row) => [row.id, row])).values()];
	};

	const at = (members: readonly Member[]): SQL => {
		if (!versioned) return named(members.map(({ id }) => id));
		const pairs = JSON.stringify(
			members.map(({ id, revision }) => [id, revision]),
		);
		return isPg(idColumn)
			? sql`(${idColumn}, ${revision}) in (select (pair->>0)::${sql.raw(idColumn.getSQLType())}, pair->>1 from json_array_elements(${pairs}::json) as pair)`
			: sql`(${idColumn}, ${revision}) in (select json_extract(value, '$[0]'), json_extract(value, '$[1]') from json_each(${pairs}))`;
	};
	const counts = (where: SQL | undefined, expected: number) =>
		sql`${totalOf(source, and(permitted, where))} = ${expected}`;

	return {
		matching: (query, hold = false) => read(options.where(query), hold),
		reached: (ids, hold = false) => read(named(ids), hold),
		unchanged: ({ members, reviewed, query }) =>
			and(
				named(members.map(({ id }) => id)),
				counts(at(reviewed), reviewed.length),
				query === null
					? undefined
					: counts(options.where(query), reviewed.length),
			) as SQL,
	};
}
