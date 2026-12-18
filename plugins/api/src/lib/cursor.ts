import {
	and,
	asc,
	Column,
	desc,
	eq,
	getTableColumns,
	gt,
	gte,
	is,
	isNull,
	lt,
	lte,
	or,
	type SQL,
	sql,
} from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { RefusalError, refuse } from "../operation.ts";
import { DEFAULT_LIMIT, LIMIT_CEILING } from "./limits.ts";

export { DEFAULT_LIMIT, LIMIT_CEILING } from "./limits.ts";

export type Direction = "asc" | "desc";

/** One column a page orders by. */
export interface Order {
	column: SQLiteColumn;
	direction: Direction;
}

/** The `sort` a procedure declaring `sort: [...keys]` takes: a key of the procedure's `sorts` (else a column key of the table) and the way round. */
export interface SortInput<K extends string = string> {
	column: K;
	direction: Direction;
}

/** What a sort key orders by: a column, or for a window an SQL expression (`sql\`${tasks.title} collate nocase\``, `bm25(...)`). */
export type Orderable = SQLiteColumn | SQL;

/** The sort key to ordering map a procedure names, for a key that is not a column of the table or orders by an expression. */
export type Sorts<K extends string = string, V = SQLiteColumn> = Record<K, V>;

type CursorValue = string | number | boolean | Date | null;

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
	idColumn: SQLiteColumn;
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

function orderOf(options: PageOptions<unknown, string>): Order[] {
	const { sort, idColumn } = options;
	if (sort) {
		const found = sortOf(sort.column, options.sorts, idColumn);
		if (!found || !isColumn(found)) {
			throw refuse(`Cannot sort by ${sort.column}`, { reason: "invalid" });
		}
		return [{ column: found, direction: sort.direction }];
	}
	return Array.isArray(options.orderBy)
		? [...options.orderBy]
		: [options.orderBy as Order];
}

export function sortOf(
	key: string,
	sorts: Readonly<Partial<Record<string, Orderable>>> | undefined,
	idColumn: SQLiteColumn,
): Orderable | undefined {
	if (sorts !== undefined && Object.hasOwn(sorts, key)) return sorts[key];
	const columns = getTableColumns(idColumn.table);
	return Object.hasOwn(columns, key) ? columns[key] : undefined;
}

function isColumn(value: Orderable): value is SQLiteColumn {
	return is(value, Column);
}

function keysOf(orders: readonly Order[], idColumn: SQLiteColumn): string[] {
	const columns = Object.entries(getTableColumns(idColumn.table));
	return orders.map(({ column }) => {
		const found = columns.find(([, each]) => each === column);
		if (!found) {
			throw new Error(
				`paginate: the order column ${column.name} is not a column of the table ${idColumn.table}`,
			);
		}
		return found[0];
	});
}

function segments(
	orders: readonly Order[],
	keys: readonly string[],
	idColumn: SQLiteColumn,
	anchor: Record<string, unknown>,
): SQL[] {
	const steps = [
		...orders.map((order, at) => ({
			column: order.column,
			direction: order.direction,
			value: (anchor[keys[at] as string] ?? null) as CursorValue,
		})),
		{
			column: idColumn,
			direction: orders[0]?.direction ?? "asc",
			value: anchor.id as CursorValue,
		},
	];
	const equal = steps.map((step) =>
		step.value === null
			? isNull(step.column)
			: eq(step.column, step.value as never),
	);
	const found: SQL[] = [];
	let branches: SQL[] = [];
	let bound: SQL | undefined;
	for (const [at, step] of [...steps.entries()].reverse()) {
		if (step.value === null) continue;
		const [past, from] = step.direction === "desc" ? [lt, lte] : [gt, gte];
		branches.unshift(
			and(...equal.slice(0, at), past(step.column, step.value as never)) as SQL,
		);
		bound = from(step.column, step.value as never);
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

interface QueryBuilder<T, C> {
	findMany(config: {
		columns?: C;
		where?: SQL;
		limit?: number;
		offset?: number;
		orderBy?: SQL[];
	}): Promise<T[]>;
}

export function orderSql(
	orders: readonly { column: Orderable; direction: Direction }[],
	idColumn: SQLiteColumn,
): SQL[] {
	const direction = orders[0]?.direction ?? "asc";
	const by = direction === "desc" ? desc : asc;
	return [
		...orders.map(
			(order) =>
				sql`${order.direction === "desc" ? desc(order.column) : asc(order.column)} nulls last`,
		),
		by(idColumn),
	];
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
	const { idColumn } = options;
	const orders = orderOf(options as PageOptions<unknown, string>);
	const keys = keysOf(orders, idColumn);

	const id = options.cursor ? decodeCursor(options.cursor) : null;
	const [anchor] = id
		? await queryBuilder.findMany({
				where: and(options.where, eq(idColumn, id)),
				limit: 1,
			})
		: [];
	if (id && !anchor) {
		throw new RefusalError({
			reason: "stale",
			message: "The list changed; read it again from the start",
			issues: [],
		});
	}
	const reads = anchor
		? segments(orders, keys, idColumn, anchor as Record<string, unknown>)
		: [undefined];
	const { columns } = options;
	const orderBy = orderSql(orders, idColumn);
	const rows: T[] = [];
	for (const segment of reads) {
		if (rows.length > limit) break;
		rows.push(
			...(await queryBuilder.findMany({
				...(columns ? { columns } : {}),
				where: and(options.where, segment),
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
