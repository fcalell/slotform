import { existsSync } from "node:fs";
import type { SqliteFamily } from "../types.ts";
import { migrationsDir } from "./layout.ts";
import { sqliteFile } from "./push.ts";
import type { MigrationStatus } from "./tooling.ts";
import { listMigrations } from "./wrangler.ts";

export async function migrationStatus(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
	from: { remote: false } | { remote: true; environment: string | null },
): Promise<MigrationStatus> {
	if (options.dialect === "sqlite") {
		const file = sqliteFile(cwd, options, env);
		if (!existsSync(file))
			return { target: `${file} does not exist yet`, lines: [], problem: null };
		const { inspectSqliteMigrations } = await import("../sqlite/migrate.ts");
		const state = inspectSqliteMigrations(file, migrationsDir(cwd, options));
		return {
			target: file,
			lines: [
				`Applied: ${state.applied.length === 0 ? "none" : state.applied.join(", ")}`,
				`Pending: ${state.pending.length === 0 ? "none" : state.pending.join(", ")}`,
			],
			problem: state.divergence,
		};
	}
	const stdout = listMigrations(
		cwd,
		options.binding,
		from.remote
			? { kind: "remote", environment: from.environment }
			: { kind: "local", persist: options.persist },
		env,
	);
	return {
		target: from.remote
			? `remote D1 ${options.binding}${from.environment ? ` of environment "${from.environment}"` : ""}`
			: `local D1 ${options.binding}`,
		lines: stdout.split("\n"),
		problem: null,
	};
}
