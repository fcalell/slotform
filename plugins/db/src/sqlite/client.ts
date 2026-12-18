import Database from "better-sqlite3";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { BUSY_TIMEOUT, FOREIGN_KEYS, WAL } from "./pragmas.ts";

interface OpenClient {
	sqlite: Database.Database;
	db: unknown;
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

/** The process's one Drizzle client of a SQLite file: opened on first use with the server pragmas, kept optimized, and shared by every later call for the same path until `closeClients`. */
export function createClient<TSchema extends Record<string, unknown>>(
	filePath: string,
	schema: TSchema,
): BetterSQLite3Database<TSchema> {
	const held = open.get(filePath);
	if (held) return held.db as BetterSQLite3Database<TSchema>;

	const sqlite = new Database(filePath);
	for (const pragma of PRAGMAS) sqlite.pragma(pragma);
	sqlite.pragma("analysis_limit = 400");
	sqlite.pragma("optimize = 0x10002");

	const db = drizzle(sqlite, { schema });
	if (open.size === 0) process.once("exit", closeClients);
	open.set(filePath, {
		sqlite,
		db,
		optimizing: setInterval(() => optimize(sqlite), OPTIMIZE_EVERY_MS).unref(),
	});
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
