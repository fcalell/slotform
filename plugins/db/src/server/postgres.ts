import { fileURLToPath } from "node:url";
import type { RuntimePlugin } from "@slotform/cli/runtime";
import { defineService } from "@slotform/node/server";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
	closeClients,
	createClient,
	type PoolBounds,
	type PostgresClient,
} from "../postgres/client.ts";
import { requireMigrated } from "../postgres/migrate.ts";
import { readingClient } from "../postgres/read.ts";
import { databaseUrl } from "../postgres/url.ts";

export default function dbRuntime<
	TSchema extends Record<string, unknown> = Record<string, unknown>,
>(options: {
	urlVar: string;
	pool?: PoolBounds;
	schema?: TSchema;
}): RuntimePlugin<"db", object, { db: NodePgDatabase<TSchema> }> {
	const schema = (options.schema ?? {}) as TSchema;
	const url = (env: unknown): string =>
		databaseUrl(options.urlVar, env as Record<string, unknown>);
	return {
		name: "db",
		validateEnv(env: unknown) {
			if ((env as Record<string, unknown>)[options.urlVar]) url(env);
		},
		context(env) {
			return { db: createClient(url(env), schema, options.pool) };
		},
		reading: ({ db }) => ({
			db: readingClient(db as PostgresClient<TSchema>),
		}),
	};
}

/** The node server's boot check: the database the env var `urlVar` names answers, and its applied migrations are exactly `folder`'s (the app's own from source, their copy beside the bundle). It changes nothing: a database that lacks a migration or followed another history refuses the start, and `slotform db apply` or `applyPostgresMigrations` applies them. */
export function requirePostgresSchema(options: {
	urlVar: string;
	folder: URL;
}): (env: NodeJS.ProcessEnv) => Promise<void> {
	return (env) =>
		requireMigrated(
			databaseUrl(options.urlVar, env),
			fileURLToPath(options.folder),
		);
}

/** The node server's service that owns this process's PostgreSQL pools: it starts before the app's own services, so when the server stops, or a later service fails to start, it closes every pool after they have released. */
export const postgresClients = defineService({
	name: "db",
	start(ctx) {
		ctx.defer((left) => closeClients(left));
	},
});
