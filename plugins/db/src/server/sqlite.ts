import { fileURLToPath } from "node:url";
import type { RuntimePlugin } from "@slotform/cli/runtime";
import { defineService } from "@slotform/node/server";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { readOnly, WRITES } from "../read-only.ts";
import { closeClients, createClient } from "../sqlite/client.ts";
import { applySqliteMigrations } from "../sqlite/migrate.ts";

const REFUSED = [...WRITES, "run", "transaction"];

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
		reading: ({ db }) => ({ db: readOnly(db, REFUSED) }),
	};
}

/** The node server's boot task: applies the committed migrations (`folder`: the app's own from source, their copy beside the bundle) to the database file the env var `fileVar` names, before the server admits work. A missing journal, an incomplete set or a database migrated by a different history refuses the start. */
export function migrateSqlite(options: {
	fileVar: string;
	folder: URL;
}): (env: NodeJS.ProcessEnv) => void {
	return (env) => {
		const file = env[options.fileVar];
		if (!file) throw new Error(`Missing env var: ${options.fileVar}`);
		applySqliteMigrations(file, fileURLToPath(options.folder));
	};
}

/** The node server's service that owns this process's SQLite clients: it starts before the app's own services, so when the server stops it closes every client after they have released. */
export const sqliteClients = defineService({
	name: "db",
	start(ctx) {
		ctx.defer(closeClients);
	},
});
