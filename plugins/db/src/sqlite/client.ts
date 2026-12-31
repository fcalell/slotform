import { BetterSQLiteSession } from "drizzle-orm/better-sqlite3/session";
import { BaseSQLiteDatabase, SQLiteSyncDialect } from "drizzle-orm/sqlite-core";
import { pairClients, querySession, relations } from "../sqlite/read.ts";
import { SqliteConnection, type SqliteRun } from "./connection.ts";

/** Drizzle over a SQLite file: every call answers at once, without a promise. */
export type SqliteDatabase<TSchema extends Record<string, unknown>> =
	BaseSQLiteDatabase<"sync", SqliteRun, TSchema>;

interface OpenClient {
	sqlite: SqliteConnection;
	clients: WeakMap<object, unknown>;
	optimizing: NodeJS.Timeout;
}

const open = new Map<string, OpenClient>();

const OPTIMIZE_EVERY_MS = 2 * 60 * 60 * 1000;

const OPENING = `
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA cache_size = -65536;
PRAGMA mmap_size = 268435456;
PRAGMA temp_store = MEMORY;
PRAGMA journal_size_limit = 67108864;
PRAGMA analysis_limit = 400;
PRAGMA optimize = 0x10002;
`;

function connect(filePath: string): OpenClient {
	const held = open.get(filePath);
	if (held) return held;
	const sqlite = new SqliteConnection(filePath);
	try {
		sqlite.exec(OPENING);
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
): SqliteDatabase<TSchema> {
	const { sqlite, clients } = connect(filePath);
	const held = clients.get(schema);
	if (held) return held as SqliteDatabase<TSchema>;
	const db = drizzle(sqlite, schema);
	clients.set(schema, db);
	return db;
}

function drizzle<TSchema extends Record<string, unknown>>(
	sqlite: SqliteConnection,
	fullSchema: TSchema,
): SqliteDatabase<TSchema> {
	const dialect = new SQLiteSyncDialect();
	const schema = relations(fullSchema);
	const Session = BetterSQLiteSession<TSchema, typeof schema.schema>;
	const Database = BaseSQLiteDatabase<"sync", SqliteRun, TSchema>;
	const writer = new Session(sqlite, dialect, schema);
	const reader = new Session(sqlite.reader, dialect, schema);
	return pairClients(
		new Database("sync", dialect, writer, schema),
		new Database(
			"sync",
			dialect,
			querySession(reader, dialect, "authorizer").session,
			schema,
		),
	);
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

function optimize(sqlite: SqliteConnection): void {
	try {
		sqlite.exec("PRAGMA optimize");
	} catch {}
}
