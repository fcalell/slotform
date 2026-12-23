import type { SQL, Table } from "@slotform/db/orm";
import type * as definitions from "../schema/tables.ts";
import type { AnyTables } from "../schema/typed.ts";

/** Every auth table as code that serves both databases reads it. */
export type StoreTables = AnyTables<
	typeof definitions.identity &
		typeof definitions.organization &
		typeof definitions.passkey &
		typeof definitions.devices &
		typeof definitions.oauth
>;

interface Rows extends PromiseLike<unknown[]> {
	where(condition: SQL | undefined): Rows;
	limit(rows: number): Rows;
	orderBy(order: unknown): Rows;
	innerJoin(table: unknown, on: unknown): Rows;
	for(strength: "update"): Rows;
}

interface Returning {
	returning(fields?: Record<string, unknown>): PromiseLike<unknown[]>;
}

type Written = PromiseLike<unknown> & Returning;

/** The part of a Drizzle database of either dialect the auth plugin uses: a statement runs when it is awaited. */
export interface Store {
	select(fields: Record<string, unknown>): { from(table: unknown): Rows };
	insert(table: unknown): {
		values(row: Record<string, unknown>): Returning;
		select(query: SQL): Returning;
	};
	update(table: unknown): {
		set(values: Record<string, unknown>): {
			where(condition: SQL | undefined): Written;
		};
	};
	delete(table: unknown): { where(condition: SQL | undefined): Written };
}

/** A write let through only while `allowed` holds as it happens. `target` names the rows it changes, null for an insert, which `allowed` decides alone; `held` is the row every write under the same rule takes first. */
export interface GuardedWrite {
	readonly table: Table;
	readonly target: SQL | null;
	readonly allowed: SQL;
	readonly held: { readonly table: Table; readonly where: SQL };
	refused(): Error;
}

/** The database the auth tables live in: its Better Auth adapter's provider, its tables, and how a guarded write is one indivisible act there. `run` receives the database to write through. */
export interface AuthStore {
	readonly provider: "sqlite" | "pg";
	readonly tables: StoreTables;
	guard<T>(
		db: Store,
		write: GuardedWrite,
		run: (db: Store) => Promise<T>,
	): Promise<T>;
}

export async function firstOf<T>(
	rows: PromiseLike<unknown[]>,
): Promise<T | undefined> {
	return (await rows)[0] as T | undefined;
}
