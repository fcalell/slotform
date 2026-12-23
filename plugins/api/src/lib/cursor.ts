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
import { RefusalError, refuse } from "../operation.ts";
import { DEFAULT_LIMIT, LIMIT_CEILING } from "./limits.ts";
import {
	type Direction,
	idList,
	isPg,
	type Orderable,
	type OrderBy,
	orderSql,
	type SqlColumn,
	totalOrder,
} from "./sql.ts";

export { DEFAULT_LIMIT, LIMIT_CEILING } from "./limits.ts";
export type { Direction, Orderable, SqlColumn } from "./sql.ts";

/** One column a page orders by. */
export type Order = OrderBy<SqlColumn>;

/** The `sort` a procedure declaring `sort: [...keys]` takes: a key of the procedure's `sorts` (else a column key of the table) and the way round. */
export interface SortInput<K extends string = string> {
	column: K;
	direction: Direction;
}

/** The sort key to ordering map a procedure names, for a key that is not a column of the table or orders by an expression. */
export type Sorts<K extends string = string, V = SqlColumn> = Record<K, V>;

function toBase64(text: string): string {
	let binary = "";
	for (const byte of new TextEncoder().encode(text)) {
		binary += String.fromCharCode(byte);
	}
	return btoa(binary);
}

function fromBase64(encoded: string): string {
	const binary = atob(encoded);
	return new TextDecoder("utf-8", { fatal: true }).decode(
		Uint8Array.from(binary, (char) => char.charCodeAt(0)),
	);
}

/** A cursor for the row after which the next page continues: that row's id alone, so no order value the caller may not read leaves the server. */
export function encodeCursor(id: string): string {
	return toBase64(JSON.stringify([id]));
}

/** The id of the row a cursor continues after; a malformed cursor refuses as `invalid`. */
export function decodeCursor(cursor: string): string {
	const malformed = () => refuse("Invalid cursor", { reason: "invalid" });
	let parsed: unknown;
	try {
		parsed = JSON.parse(fromBase64(cursor));
	} catch {
		throw malformed();
	}
	if (!Array.isArray(parsed) || parsed.length !== 1) throw malformed();
	const [id] = parsed as [unknown];
	if (typeof id !== "string" || !id) throw malformed();
	return id;
}

/** A limit within 1 and `LIMIT_CEILING` (the procedure's own `maxLimit` already bounded what it took), defaulting to `DEFAULT_LIMIT`. */
export function clampLimit(limit: number | undefined): number {
	return Math.max(1, Math.min(limit ?? DEFAULT_LIMIT, LIMIT_CEILING));
}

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

export interface PaginatedResult<T> {
	data: T[];
	nextCursor: string | null;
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
