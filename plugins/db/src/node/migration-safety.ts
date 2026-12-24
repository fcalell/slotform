import { existsSync } from "node:fs";
import { migrationSetProblems } from "../migrations/history.ts";
import type { SqliteFamily } from "../types.ts";
import { deadFtsTriggers } from "./fts.ts";
import {
	migrationFiles,
	migrationsDir,
	missingSnapshots,
	readJournal,
	readSnapshot,
} from "./layout.ts";
import { schemaDrifted } from "./push.ts";
import {
	dropLines,
	EMPTY_SNAPSHOT,
	readSchema,
	type SqliteSnapshot,
	schemaDrops,
} from "./schema.ts";
import type { MigrationCheck } from "./tooling.ts";

export function committedDrops(
	cwd: string,
	options: SqliteFamily,
): Map<string, string[]> {
	const dir = migrationsDir(cwd, options);
	const entries = readJournal(dir) ?? [];
	const drops = new Map<string, string[]>();
	for (const [at, entry] of entries.entries()) {
		const prevEntry = entries[at - 1];
		const prev = prevEntry ? readSnapshot(dir, prevEntry) : EMPTY_SNAPSHOT;
		const lines = dropLines(
			schemaDrops(prev, readSnapshot<SqliteSnapshot>(dir, entry)),
		);
		if (lines.length > 0) drops.set(`${entry.tag}.sql`, lines);
	}
	return drops;
}

/** Why the pending migrations may not run under the release now live: together they add a shape and drop one, so no release between them moved the live code off what is dropped. Null on a database that has run none, and for a change that only adds or only drops. */
export function formatUnsafeRollout(
	cwd: string,
	options: SqliteFamily,
	applied: number,
): string | null {
	const dir = migrationsDir(cwd, options);
	const entries = readJournal(dir) ?? [];
	const live = entries[applied - 1];
	const last = entries.at(-1);
	if (!live || !last) return null;
	const before = readSnapshot(dir, live);
	const after = readSnapshot(dir, last);
	const dropped = dropLines(schemaDrops(before, after));
	const added = dropLines(schemaDrops(after, before)).map((line) =>
		line.replace(/^drops/, "adds"),
	);
	if (dropped.length === 0 || added.length === 0) return null;
	return [
		"The pending migrations add a shape and drop another in one deploy, while the worker now live still serves and may use what they drop:",
		...[...added, ...dropped].map((line) => `  - ${line}`),
		"",
		"Deploy what they add first, with the code that writes both; drop the old shape in a later deploy, once no live code uses it (guide/destructive-change.md of @slotform/db).",
	].join("\n");
}

export function formatIncompleteSet(
	cwd: string,
	options: SqliteFamily,
): string | null {
	const dir = migrationsDir(cwd, options);
	if (!existsSync(dir)) return null;
	const problems = [
		...migrationSetProblems(dir, "sqlite"),
		...missingSnapshots(dir),
	];
	if (problems.length === 0) return null;
	return [
		`The migrations in ${options.migrations} are not a complete ordered set:`,
		...problems.map((p) => `  - ${p}`),
		"Restore the missing files from version control. Never hand-edit the journal.",
	].join("\n");
}

/** The drift problem, formatted: the schema, or a full-text index, changed with no committed migration; null when the migrations match. */
export async function formatDrift(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
): Promise<string | null> {
	return (await schemaDrifted(cwd, options, env))
		? "Schema drift: `src/schema` has changes with no committed migration. Run `slotform db generate` and commit the migration."
		: null;
}

/** What a full-text index's content table lost to a rebuild: each index a committed migration rebuilt the table of without creating its triggers again. Its writes no longer reach the index. */
export function formatDeadTriggers(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
): string | null {
	const dead = deadFtsTriggers(
		migrationsDir(cwd, options),
		readSchema(cwd, env, { dialect: "sqlite", snapshot: false })?.fts ?? [],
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

export async function formatFailedMigration(
	cwd: string,
	options: SqliteFamily,
): Promise<string | null> {
	const dir = migrationsDir(cwd, options);
	if (migrationFiles(dir).length === 0) return null;
	const { applySqliteMigrations } = await import("../sqlite/migrate.ts");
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

/** The checks `slotform db check` runs and a D1 deploy refuses on, in that order. */
export const migrationChecks = (
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
): readonly MigrationCheck[] => [
	{
		problem: "incomplete migration set",
		code: "DB_MIGRATION_SET",
		pass: "The migrations are a complete ordered set.",
		run: () => formatIncompleteSet(cwd, options),
	},
	{
		problem: "drift",
		code: "DB_DRIFT",
		pass: "No schema drift.",
		run: () => formatDrift(cwd, options, env),
	},
	{
		problem: "full-text triggers",
		code: "DB_FTS_TRIGGERS",
		pass: "Full-text indexes keep their triggers.",
		run: () => formatDeadTriggers(cwd, options, env),
	},
	{
		problem: "migration does not apply",
		code: "DB_MIGRATION_FAILS",
		pass: "Every migration applies to an empty database.",
		run: () => formatFailedMigration(cwd, options),
	},
];
