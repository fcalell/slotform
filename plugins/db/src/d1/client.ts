import type { BatchItem } from "drizzle-orm/batch";
import {
	type AnyD1Database,
	DrizzleD1Database,
	drizzle,
	SQLiteD1Session,
} from "drizzle-orm/d1";
import { SQLiteAsyncDialect, SQLiteSelectBase } from "drizzle-orm/sqlite-core";
import { SQLiteRelationalQuery } from "drizzle-orm/sqlite-core/query-builders/query";
import { pairClients, querySession, relations } from "../sqlite/read.ts";

const cache = new WeakMap<object, WeakMap<object, unknown>>();

export function createClient<TSchema extends Record<string, unknown>>(
	d1: AnyD1Database,
	schema: TSchema,
): DrizzleD1Database<TSchema> {
	let clients = cache.get(d1);
	if (clients === undefined) {
		clients = new WeakMap();
		cache.set(d1, clients);
	}
	const held = clients.get(schema);
	if (held) return held as DrizzleD1Database<TSchema>;
	const dialect = new SQLiteAsyncDialect();
	const tables = relations(schema);
	const driver = new SQLiteD1Session(d1, dialect, tables);
	const { session, checked } = querySession(driver, dialect, "builders");
	const reader = new DrizzleD1Database<TSchema>(
		"async",
		dialect,
		Object.assign(session, {
			batch(queries: readonly BatchItem<"sqlite">[]) {
				const reads = queries.map((query) => {
					if (
						!(
							query instanceof SQLiteSelectBase ||
							query instanceof SQLiteRelationalQuery
						) ||
						Reflect.get(query, "session") !== session
					)
						throw new Error(
							"A D1 query can batch only reads from its own database.",
						);
					const prepared = checked.get(query.prepare());
					if (!prepared)
						throw new Error("The D1 batch contains an unchecked query.");
					return { _: query._, _prepare: () => prepared };
				});
				return driver.batch(reads);
			},
		}),
		tables,
	);
	const client = pairClients(drizzle(d1, { schema }), reader);
	clients.set(schema, client);
	return client;
}
