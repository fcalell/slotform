import { existsSync } from "node:fs";
import type { ResolvedDbOptions } from "../types.ts";
import { runCommand } from "./exec.ts";
import { migrationsDir } from "./layout.ts";
import { sqliteFile } from "./push.ts";
import { localD1Flags, remoteD1Flags } from "./wrangler.ts";

export interface MigrationStatus {
	target: string;
	lines: string[];
	problem: string | null;
}

export async function migrationStatus(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	{ remote }: { remote: boolean },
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
	const databaseId = options.databaseId;
	if (!databaseId) throw new Error("No databaseId configured");
	const { stdout } = runCommand(
		"npx",
		[
			"wrangler",
			"d1",
			"migrations",
			"list",
			databaseId,
			...(remote ? remoteD1Flags() : localD1Flags()),
		],
		cwd,
		env,
	);
	return {
		target: `${remote ? "remote" : "local"} D1 ${databaseId}`,
		lines: stdout.split("\n"),
		problem: null,
	};
}
