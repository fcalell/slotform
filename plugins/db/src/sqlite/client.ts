import Database from "better-sqlite3";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { BUSY_TIMEOUT, FOREIGN_KEYS, WAL } from "./pragmas.ts";

interface OpenClient {
	sqlite: Database.Database;
	clients: WeakMap<object, unknown>;
	optimizing: NodeJS.Timeout;
}

const open = new Map<string, OpenClient>();

const OPTIMIZE_EVERY_MS = 2 * 60 * 60 * 1000;

const PRAGMAS = [
	WAL,
	"synchronous = NORMAL",
	BUSY_TIMEOUT,
	FOREIGN_KEYS,
	"cache_size = -65536",
	"mmap_size = 268435456",
	"temp_store = MEMORY",
	"journal_size_limit = 67108864",
] as const;

function connect(filePath: string): OpenClient {
	const held = open.get(filePath);
	if (held) return held;
	const sqlite = new Database(filePath);
	try {
		for (const pragma of PRAGMAS) sqlite.pragma(pragma);
		sqlite.pragma("analysis_limit = 400");
		sqlite.pragma("optimize = 0x10002");
	} catch (error) {
		sqlite.close();
		throw error;
	}
	if (open.size === 0) process.once("exit", closeClients);
	const client: OpenClient = {
		sqlite,
		clients: new WeakMap(),
		optimizing: setInterval(() => optimize(sqlite), OPTIMIZE_EVERY_MS).unref(),
	};
	open.set(filePath, client);
	return client;
}

/** A Drizzle client of a SQLite file typed by `schema`: the file's one connection, opened on first use with the server pragmas (closed again when they fail), kept optimized and shared until `closeClients`; one client per schema over it. */
export function createClient<TSchema extends Record<string, unknown>>(
	filePath: string,
	schema: TSchema,
): BetterSQLite3Database<TSchema> {
	const { sqlite, clients } = connect(filePath);
	const held = clients.get(schema);
	if (held) return held as BetterSQLite3Database<TSchema>;
	const db = drizzle(sqlite, { schema });
	clients.set(schema, db);
	return db;
}

/** Optimizes and closes every client `createClient` opened in this process; a later `createClient` opens its file afresh. */
export function closeClients(): void {
	process.off("exit", closeClients);
	for (const [filePath, client] of open) {
		open.delete(filePath);
		clearInterval(client.optimizing);
		optimize(client.sqlite);
		client.sqlite.close();
	}
}

function optimize(sqlite: Database.Database): void {
	try {
		if (sqlite.open) sqlite.pragma("optimize");
	} catch {}
}
