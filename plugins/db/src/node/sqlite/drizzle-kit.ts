import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { runCommand } from "../exec.ts";
import { DB_KIT_DIR } from "../layout.ts";
import { drizzleKitDir } from "../schema.ts";
import { EMPTY_SNAPSHOT, type SqliteSnapshot } from "./snapshot.ts";

const DRIVER = new URL(
	`./kit-driver${import.meta.url.slice(import.meta.url.lastIndexOf("."))}`,
	import.meta.url,
).href;

const FAILED = /^\s*(?:[A-Za-z]*Error\b|ERROR\b)/m;

/** The schema a SQLite file holds, as drizzle-kit reads it: `drizzle-kit pull` into a private folder writes the snapshot it introspected through the connection `kit-driver.ts` hands it, leaving out the tables `exclude` names. */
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
			[
				"--import",
				DRIVER,
				join(drizzleKitDir(), "bin.cjs"),
				"pull",
				"--config",
				config,
			],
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
