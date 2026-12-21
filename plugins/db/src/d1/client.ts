import type { DrizzleD1Database } from "drizzle-orm/d1";
import { type AnyD1Database, drizzle } from "drizzle-orm/d1";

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
	const client = drizzle(d1, { schema });
	clients.set(schema, client);
	return client;
}
