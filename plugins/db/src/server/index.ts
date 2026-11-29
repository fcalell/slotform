import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { RuntimePlugin } from "@slotform/cli/runtime";
import Database from "better-sqlite3";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { createClient } from "../sqlite/client.ts";
import { BUSY_TIMEOUT, WAL } from "../sqlite/pragmas.ts";

export default function dbRuntime<
	TSchema extends Record<string, unknown> = Record<string, unknown>,
>(options: {
	fileVar: string;
	schema?: TSchema;
}): RuntimePlugin<"db", object, { db: BetterSQLite3Database<TSchema> }> {
	const schema = (options.schema ?? {}) as TSchema;
	const file = (env: unknown): string => {
		const value = (env as Record<string, unknown>)[options.fileVar];
		if (typeof value !== "string" || value === "") {
			throw new Error(`Missing env var: ${options.fileVar}`);
		}
		return value;
	};
	return {
		name: "db",
		validateEnv(env: unknown) {
			file(env);
		},
		context(env) {
			return { db: createClient(file(env), schema) };
		},
	};
}

/** The node server's boot task: applies the committed migrations (`folder`: the app's own from source, their copy beside the bundle) to the database file the env var `fileVar` names in the env the server boots with, the ones `slotform db apply` would, in the same journal, so the box needs no CLI. */
export function migrateSqlite(options: {
	fileVar: string;
	folder: URL;
}): (env: NodeJS.ProcessEnv) => void {
	return (env) => {
		const file = env[options.fileVar];
		const folder = fileURLToPath(options.folder);
		if (!file || !existsSync(join(folder, "meta", "_journal.json"))) return;
		mkdirSync(dirname(file), { recursive: true });
		const sqlite = new Database(file);
		try {
			sqlite.pragma(WAL);
			sqlite.pragma(BUSY_TIMEOUT);
			migrate(drizzle(sqlite), { migrationsFolder: folder });
		} finally {
			sqlite.close();
		}
	};
}
