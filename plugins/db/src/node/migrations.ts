import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import {
	type MigrationDialect,
	type MigrationState,
	migrationSetProblems,
} from "../migrations/history.ts";
import {
	appendMigrations,
	type Chained,
	type FolderFormat,
	migrationFiles,
	migrationsDir,
	missingSnapshots,
	type NewMigration,
	newestSnapshot,
} from "./layout.ts";
import { migrationLockPath, withMigrationLock } from "./lock.ts";
import type {
	DatabaseTooling,
	MigrationCheck,
	MigrationStatus,
} from "./tooling.ts";

const CUSTOM_SQL = "-- Custom migration: write its SQL below.\n";

type Folder = { migrations: string };

export function generator<S extends Chained>(
	cwd: string,
	options: Folder,
	format: FolderFormat<S>,
	plan: (
		prev: S,
		dir: string,
	) => Promise<{
		adds: NewMigration<S>[];
		dropped: string[];
		warnings?: string[];
	}>,
): DatabaseTooling["generate"] {
	return (review, { custom, name }) =>
		withMigrationLock(migrationLockPath(cwd), async () => {
			const dir = migrationsDir(cwd, options);
			const broken = existsSync(dir)
				? migrationSetProblems(dir, format.dialect)
				: [];
			if (broken.length > 0)
				throw new Error(
					[
						`Not generating over an incomplete migration set in ${dir}:`,
						...broken.map((p) => `  - ${p}`),
					].join("\n"),
				);
			const prev = newestSnapshot(dir, format);

			const {
				adds,
				dropped,
				warnings = [],
			} = custom
				? {
						adds: [
							{
								name: name ?? "custom",
								sql: CUSTOM_SQL,
								snapshot: { ...prev, id: randomUUID() },
							},
						],
						dropped: [],
					}
				: await plan(prev, dir);
			if (dropped.length > 0 || warnings.length > 0)
				await review([
					`Generate a migration in ${options.migrations} that:`,
					...dropped.map((d) => `  - ${d}`),
					...(dropped.length > 0
						? [
								"Old code still reads the dropped shape while a rolling deploy runs and after a rollback.",
								"Generate it only as the contract step, once no running or rollback code reads it.",
							]
						: []),
					...warnings,
				]);
			if (adds.length === 0) return [];
			return appendMigrations(dir, adds, format).map((name) => ({ name }));
		});
}

export function migrationStatus(
	target: string,
	{ applied, pending, divergence }: MigrationState,
): MigrationStatus {
	const list = (tags: string[]) =>
		tags.length === 0 ? "none" : tags.join(", ");
	return {
		target,
		lines: [`Applied: ${list(applied)}`, `Pending: ${list(pending)}`],
		problem: divergence,
	};
}

function incomplete(
	cwd: string,
	options: Folder,
	dialect: MigrationDialect,
): string | null {
	const dir = migrationsDir(cwd, options);
	if (!existsSync(dir)) return null;
	const problems = [
		...migrationSetProblems(dir, dialect),
		...missingSnapshots(dir),
	];
	if (problems.length === 0) return null;
	return [
		`The migrations in ${options.migrations} are not a complete ordered set:`,
		...problems.map((p) => `  - ${p}`),
		"Restore the missing files from version control. Never hand-edit the journal.",
	].join("\n");
}

export function migrationChecks(
	cwd: string,
	options: Folder,
	dialect: MigrationDialect,
	drifted: () => Promise<boolean>,
	apply: (dir: string) => Promise<void>,
	...extra: MigrationCheck[]
): readonly MigrationCheck[] {
	return [
		{
			problem: "incomplete migration set",
			code: "DB_MIGRATION_SET",
			pass: "The migrations are a complete ordered set.",
			run: () => incomplete(cwd, options, dialect),
		},
		{
			problem: "drift",
			code: "DB_DRIFT",
			pass: "No schema drift.",
			run: async () =>
				(await drifted())
					? "Schema drift: `src/schema` has changes with no committed migration. Run `slotform db generate` and commit the migration."
					: null,
		},
		...extra,
		{
			problem: "migration does not apply",
			code: "DB_MIGRATION_FAILS",
			pass: "Every migration applies to an empty database.",
			async run() {
				const dir = migrationsDir(cwd, options);
				if (migrationFiles(dir).length === 0) return null;
				try {
					await apply(dir);
					return null;
				} catch (err) {
					const why = err instanceof Error ? err.message : String(err);
					return [
						`The committed migrations fail to build a database from nothing: ${why}`,
						"",
						"Fix the schema and run `slotform db generate` again, or, for a migration not yet applied anywhere, correct the statement in the file.",
					].join("\n");
				}
			},
		},
	];
}
