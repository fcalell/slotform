import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { DatabasePool, type PoolBounds } from "./pool.ts";
import { targetOf } from "./url.ts";

export type { PoolBounds } from "./pool.ts";
export type { RefusedReason } from "./refused.ts";
export { DatabaseRefused } from "./refused.ts";

/** A Drizzle client of a PostgreSQL database typed by its schema, over the pool this process shares for that database. */
export type PostgresClient<TSchema extends Record<string, unknown>> =
	NodePgDatabase<TSchema> & { $client: Pool };

interface OpenPool {
	pool: DatabasePool;
	clients: WeakMap<object, unknown>;
}

const open = new Map<string, OpenPool>();

const CLOSE_MS = 5000;

function connect(url: string, bounds: PoolBounds): OpenPool {
	const held = open.get(url);
	if (!held) {
		const opened = {
			pool: new DatabasePool(url, bounds),
			clients: new WeakMap<object, unknown>(),
		};
		open.set(url, opened);
		return opened;
	}
	for (const [name, asked] of Object.entries(bounds)) {
		const has = held.pool.bounds[name as keyof PoolBounds];
		if (asked !== undefined && asked !== has)
			throw new Error(
				`${targetOf(url)} is open in this process with ${name} ${has}, and was asked for again with ${asked}. One process keeps one pool per database: give both calls the same bounds, or leave them out of the second.`,
			);
	}
	return held;
}

/** A Drizzle client of the PostgreSQL database `url` names, typed by `schema`: one bounded pool per URL for the process, opened on first use and shared until `closeClients`, with one client per schema over it. Connections open as statements need them. */
export function createClient<TSchema extends Record<string, unknown>>(
	url: string,
	schema: TSchema,
	bounds: PoolBounds = {},
): PostgresClient<TSchema> {
	const { pool, clients } = connect(url, bounds);
	const held = clients.get(schema);
	if (held) return held as PostgresClient<TSchema>;
	const db = drizzle({ client: pool as Pool, schema });
	clients.set(schema, db);
	return db;
}

/** Closes every pool `createClient` opened in this process: work in progress has `within` milliseconds (5000) to end before its connection is cut. A later `createClient` opens its database afresh. */
export async function closeClients(within = CLOSE_MS): Promise<void> {
	const pools = [...open.values()];
	open.clear();
	await Promise.all(pools.map(({ pool }) => pool.close(within)));
}
