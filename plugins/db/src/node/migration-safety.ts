import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
} from "node:fs";
import { join, relative } from "node:path";
import { migrationSetProblems } from "../sqlite/history.ts";
import { applySqliteMigrations } from "../sqlite/migrate.ts";
import type { ResolvedDbOptions } from "../types.ts";
import { runDrizzleKit, writeDrizzleConfig } from "./drizzle-kit.ts";
import {
	deadFtsTriggers,
	loadFtsDefinitions,
	migratedFts,
	pendingFtsMigrations,
} from "./fts.ts";
import {
	DB_KIT_DIR,
	migrationFiles,
	migrationsDir,
	missingSnapshots,
	readJournal,
	readSnapshot,
	type Snapshot,
} from "./layout.ts";

const ALLOW_DESTRUCTIVE_MARKER = "slotform:allow-destructive";

interface DropReport {
	tables: string[];
	columns: { table: string; column: string }[];
	views: string[];
}

function diffSnapshots(prev: Snapshot, next: Snapshot): DropReport {
	const prevTables = prev.tables ?? {};
	const nextTables = next.tables ?? {};
	const tables = Object.keys(prevTables)
		.filter((t) => !(t in nextTables))
		.sort();

	const columns: { table: string; column: string }[] = [];
	for (const [table, def] of Object.entries(prevTables)) {
		const nextTable = nextTables[table];
		if (!nextTable) continue;
		const nextColumns = nextTable.columns ?? {};
		for (const column of Object.keys(def.columns ?? {})) {
			if (!(column in nextColumns)) columns.push({ table, column });
		}
	}
	columns.sort(
		(a, b) =>
			a.table.localeCompare(b.table) || a.column.localeCompare(b.column),
	);

	const nextViews = next.views ?? {};
	const views = Object.keys(prev.views ?? {})
		.filter((v) => !(v in nextViews))
		.sort();

	return { tables, columns, views };
}

const sameSchema = (a: Snapshot, b: Snapshot): boolean =>
	JSON.stringify([a.tables ?? {}, a.views ?? {}]) ===
	JSON.stringify([b.tables ?? {}, b.views ?? {}]);

function formatDropReport(migration: string, report: DropReport): string {
	const lines: string[] = [];
	for (const t of report.tables) lines.push(`  - drops table "${t}"`);
	for (const v of report.views) lines.push(`  - drops view "${v}"`);
	for (const c of report.columns)
		lines.push(`  - drops column "${c.column}" on table "${c.table}"`);

	return [
		`Destructive migration ${migration}:`,
		...lines,
		"",
		"A drop breaks the live worker mid-deploy — old code still reads the",
		"dropped shape during the rollout window. Use expand/contract: ship the",
		"additive change, deploy, migrate data off the old shape, then drop it in a",
		"later release.",
		"",
		`If this drop is intentional and safe, add a "-- ${ALLOW_DESTRUCTIVE_MARKER}"`,
		`line anywhere in ${migration}.`,
	].join("\n");
}

export function formatUnacknowledgedDrops(
	cwd: string,
	options: ResolvedDbOptions,
): string | null {
	const dir = migrationsDir(cwd, options);
	const entries = readJournal(dir) ?? [];
	const reports: string[] = [];
	for (const [at, entry] of entries.entries()) {
		const prevEntry = entries[at - 1];
		const prev = prevEntry ? readSnapshot(dir, prevEntry) : {};
		const next = readSnapshot(dir, entry);
		if (sameSchema(prev, next)) continue;
		const report = diffSnapshots(prev, next);
		const migration = `${entry.tag}.sql`;
		const sqlPath = join(dir, migration);
		const sql = existsSync(sqlPath) ? readFileSync(sqlPath, "utf-8") : "";
		const drops =
			report.tables.length + report.columns.length + report.views.length;
		if (drops === 0 || acknowledged(sql)) continue;
		reports.push(formatDropReport(migration, report));
	}
	return reports.length > 0 ? reports.join("\n\n") : null;
}

const acknowledged = (sql: string): boolean =>
	sql
		.split("\n")
		.some((line) => line.trim() === `-- ${ALLOW_DESTRUCTIVE_MARKER}`);

export function formatIncompleteSet(
	cwd: string,
	options: ResolvedDbOptions,
): string | null {
	const dir = migrationsDir(cwd, options);
	if (!existsSync(dir)) return null;
	const problems = [...migrationSetProblems(dir), ...missingSnapshots(dir)];
	if (problems.length === 0) return null;
	return [
		`The migrations in ${options.migrations} are not a complete ordered set:`,
		...problems.map((p) => `  - ${p}`),
		"Restore the missing files from version control. Never hand-edit the journal.",
	].join("\n");
}

/** The drift problem, formatted: the schema, or a full-text index, changed with no committed migration; null when the migrations match. */
export function formatDrift(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
): string | null {
	const dir = migrationsDir(cwd, options);
	mkdirSync(join(cwd, DB_KIT_DIR), { recursive: true });
	const scratch = mkdtempSync(join(cwd, DB_KIT_DIR, "drift-"));
	const driftAbs = join(scratch, "migrations");
	const configAbs = join(scratch, "drizzle.config.ts");
	try {
		if (existsSync(dir)) cpSync(dir, driftAbs, { recursive: true });
		const before = migrationFiles(driftAbs).length;

		writeDrizzleConfig(configAbs, {
			schema: "./src/schema/index.ts",
			out: `./${relative(cwd, driftAbs)}`,
		});

		runDrizzleKit(cwd, ["generate", "--config", configAbs], env, {
			createOnConflict: true,
		});

		const drift =
			migrationFiles(driftAbs).length > before ||
			pendingFtsMigrations(loadFtsDefinitions(cwd, env), migratedFts(dir))
				.length > 0;
		return drift
			? "Schema drift: `src/schema` has changes with no committed migration. Run `slotform db generate` and commit the migration."
			: null;
	} finally {
		rmSync(scratch, { recursive: true, force: true });
	}
}

/** What a full-text index's content table lost to a rebuild: each index a committed migration rebuilt the table of without creating its triggers again. Its writes no longer reach the index. */
export function formatDeadTriggers(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
): string | null {
	const dead = deadFtsTriggers(
		migrationsDir(cwd, options),
		loadFtsDefinitions(cwd, env),
	);
	if (dead.length === 0) return null;
	return [
		"A migration rebuilds a table with a full-text index and leaves it without its triggers, so writes stop reaching the index:",
		...dead.map(
			(d) =>
				`  - ${d.migration} rebuilds "${d.table}"; the triggers of "${d.index}" are not created again`,
		),
		"",
		"Append the resync that `slotform db generate` writes after a rebuild to that migration: DROP TRIGGER IF EXISTS and CREATE TRIGGER for `<index>_ai`, `_ad` and `_au` (copy them from the index's `fts_<index>` migration), then INSERT INTO `<index>`(`<index>`) VALUES ('rebuild').",
		"Do not edit a migration already applied to a database you keep: add a new custom migration (`slotform db generate --custom`) with the same statements.",
	].join("\n");
}

export function formatFailedMigration(
	cwd: string,
	options: ResolvedDbOptions,
): string | null {
	const dir = migrationsDir(cwd, options);
	if (migrationFiles(dir).length === 0) return null;
	try {
		applySqliteMigrations(":memory:", dir);
		return null;
	} catch (err) {
		const why = err instanceof Error ? err.message : String(err);
		return [
			`The committed migrations fail to build a database from nothing: ${why}`,
			"",
			"Fix the schema and run `slotform db generate` again, or, for a migration not yet applied anywhere, correct the statement in the file.",
		].join("\n");
	}
}

/** The checks `slotform db check` runs and a d1 deploy refuses on, in that order: each formats its problem, or returns null. */
export const MIGRATION_CHECKS = [
	{
		problem: "incomplete migration set",
		code: "DB_MIGRATION_SET",
		pass: "The migrations are a complete ordered set.",
		run: formatIncompleteSet,
	},
	{
		problem: "drift",
		code: "DB_DRIFT",
		pass: "No schema drift.",
		run: formatDrift,
	},
	{
		problem: "destructive migration",
		code: "DB_DESTRUCTIVE",
		pass: "No unacknowledged destructive changes.",
		run: formatUnacknowledgedDrops,
	},
	{
		problem: "full-text triggers",
		code: "DB_FTS_TRIGGERS",
		pass: "Full-text indexes keep their triggers.",
		run: formatDeadTriggers,
	},
	{
		problem: "migration does not apply",
		code: "DB_MIGRATION_FAILS",
		pass: "Every migration applies to an empty database.",
		run: formatFailedMigration,
	},
] as const;
