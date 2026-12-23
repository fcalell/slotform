import { join } from "node:path";
import type { SqliteFamily } from "../types.ts";
import { migrationFiles, migrationsDir } from "./layout.ts";
import { migrationChecks } from "./migration-safety.ts";
import {
	applyMigrationsLocal,
	generateMigrations,
	localTarget,
	pushSchemaLocal,
} from "./push.ts";
import { resetLocal } from "./reset.ts";
import { executeSeed, planSeed, type SeedStore } from "./seed-sqlite.ts";
import { migrationStatus } from "./status.ts";
import { type DatabaseTooling, NOTHING_COMMITTED } from "./tooling.ts";

export function sqliteTooling(
	cwd: string,
	settings: SqliteFamily,
	env: NodeJS.ProcessEnv,
): DatabaseTooling {
	const local: SeedStore = { kind: "local" };
	return {
		target: () => localTarget(cwd, settings, env),
		push: (review) => pushSchemaLocal(cwd, settings, env, review),
		generate: (review, options) =>
			generateMigrations(cwd, settings, env, review, options),
		apply: () => applyMigrationsLocal(cwd, settings, env),
		status: () => migrationStatus(cwd, settings, env, { remote: false }),
		checks: migrationChecks(cwd, settings, env),
		reset: (review) => resetLocal(cwd, settings, env, review),
		planSeed: (options) => planSeed(cwd, settings, env, local, options),
		executeSeed: (plan) => executeSeed(cwd, settings, env, local, plan),
		async scratch({ dir, state }) {
			if (migrationFiles(migrationsDir(cwd, settings)).length === 0)
				throw new Error(NOTHING_COMMITTED);
			const file = join(dir, "database.sqlite");
			const scratch = settings.dialect === "sqlite" ? file : state;
			await applyMigrationsLocal(cwd, settings, env, scratch);
			const store: SeedStore = { kind: "scratch", scratch };
			const plan = await planSeed(cwd, settings, env, store, { prune: true });
			if (plan) await executeSeed(cwd, settings, env, store, plan);
			return {
				env: settings.dialect === "sqlite" ? { [settings.fileVar]: file } : {},
			};
		},
	};
}
