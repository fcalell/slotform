import Database from "better-sqlite3";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { BUSY_TIMEOUT, FOREIGN_KEYS, WAL } from "./pragmas.ts";

const cache = new Map<string, unknown>();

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

export function createClient<TSchema extends Record<string, unknown>>(
	filePath: string,
	schema: TSchema,
): BetterSQLite3Database<TSchema> {
	if (cache.has(filePath))
		return cache.get(filePath) as BetterSQLite3Database<TSchema>;

	const sqlite = new Database(filePath);
	for (const pragma of PRAGMAS) sqlite.pragma(pragma);
	sqlite.pragma("analysis_limit = 400");
	sqlite.pragma("optimize = 0x10002");
	keepOptimized(sqlite);

	const db = drizzle(sqlite, { schema });
	cache.set(filePath, db);
	return db;
}

function keepOptimized(sqlite: Database.Database): void {
	const optimize = () => {
		try {
			if (sqlite.open) sqlite.pragma("optimize");
		} catch {}
	};
	setInterval(optimize, OPTIMIZE_EVERY_MS).unref();
	process.once("exit", optimize);
}
