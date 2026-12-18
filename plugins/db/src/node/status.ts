import { existsSync } from "node:fs";
import type { DbSettings } from "../types.ts";
import { migrationsDir } from "./layout.ts";
import { sqliteFile } from "./push.ts";
import { listMigrations } from "./wrangler.ts";

export interface MigrationStatus {
	target: string;
	lines: string[];
	problem: string | null;
}

export async function migrationStatus(
	cwd: string,
	options: DbSettings,
	env: NodeJS.ProcessEnv,
	{ remote, environment }: { remote: boolean; environment: string | null },
): Promise<MigrationStatus> {
	if (options.dialect === "sqlite") {
		if (remote)
			throw new Error("`--remote` does not apply to the sqlite dialect");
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
		remote
			? { kind: "remote", environment }
			: { kind: "local", persist: options.persist },
		env,
	);
	return {
		target: remote
			? `remote D1 ${options.binding}${environment ? ` of environment "${environment}"` : ""}`
			: `local D1 ${options.binding}`,
		lines: stdout.split("\n"),
		problem: null,
	};
}
