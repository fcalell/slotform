import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { runCommand } from "./exec.ts";
import { DB_KIT_DIR } from "./layout.ts";
import {
	drizzleKitDir,
	EMPTY_SNAPSHOT,
	type SqliteSnapshot,
} from "./schema.ts";

export function assertSqliteDriver(): void {
	const requireFromKit = createRequire(join(drizzleKitDir(), "bin.cjs"));
	try {
		const Database = requireFromKit("better-sqlite3");
		new Database(":memory:").close();
	} catch (err) {
		const detail =
			err instanceof Error ? err.message.split("\n")[0] : String(err);
		throw new Error(
			`better-sqlite3 failed to load from drizzle-kit (${detail}). Build its binding: approve the build (allowBuilds: better-sqlite3: true in pnpm-workspace.yaml) and run \`pnpm rebuild better-sqlite3\`, then retry.`,
		);
	}
}

const FAILED = /^\s*(?:[A-Za-z]*Error\b|ERROR\b)/m;

/** The schema a SQLite file holds, as drizzle-kit reads it: `drizzle-kit pull` into a private folder writes the snapshot it introspected, leaving out the tables `exclude` names. */
export function introspectSqlite(
	cwd: string,
	file: string,
	exclude: string[],
	env: NodeJS.ProcessEnv,
): SqliteSnapshot {
	const root = join(cwd, DB_KIT_DIR);
	mkdirSync(root, { recursive: true });
	const scratch = mkdtempSync(join(root, "pull-"));
	try {
		const config = join(scratch, "drizzle.config.ts");
		const body = JSON.stringify(
			{
				dialect: "sqlite",
				out: join(scratch, "out"),
				dbCredentials: { url: file },
				tablesFilter: exclude.map((t) => `!${t}`),
			},
			null,
			"\t",
		);
		writeFileSync(config, `export default ${body};\n`, "utf-8");
		const result = runCommand(
			process.execPath,
			[join(drizzleKitDir(), "bin.cjs"), "pull", "--config", config],
			cwd,
			env,
		);
		if (FAILED.test(result.stderr) || FAILED.test(result.stdout))
			throw new Error(
				`drizzle-kit could not read ${file}:\n${result.stderr || result.stdout}`,
			);
		const snapshot = join(scratch, "out", "meta", "0000_snapshot.json");
		if (!existsSync(snapshot)) return EMPTY_SNAPSHOT;
		return JSON.parse(readFileSync(snapshot, "utf-8")) as SqliteSnapshot;
	} finally {
		rmSync(scratch, { recursive: true, force: true });
	}
}
