import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { FtsDefinition } from "../../fts.ts";
import { SqliteConnection } from "../../sqlite/connection.ts";
import {
	applySqliteMigrations,
	inspectSqliteMigrations,
} from "../../sqlite/migrate.ts";
import type { SqliteSettings } from "../../types.ts";
import { migrationFiles, migrationsDir } from "../layout.ts";
import { migrationLockPath, withMigrationLock } from "../lock.ts";
import { migrationStatus } from "../migrations.ts";
import {
	holdsRegistry,
	MASTER_SQL,
	type MasterRow,
	REGISTERED_SQL,
} from "../sqlite/fts.ts";
import { sqliteChecks, sqliteGenerator } from "../sqlite/migrations.ts";
import { describe, OBJECTS, type StoredObject } from "../sqlite/objects.ts";
import {
	approvePush,
	type Count,
	type PushPlan,
	planPush,
	plural,
	pushSchema,
	refuseResultCollisions,
} from "../sqlite/push.ts";
import type { SqliteSnapshot } from "../sqlite/snapshot.ts";
import {
	type DatabaseTooling,
	NOTHING_COMMITTED,
	type ReviewDrops,
} from "../tooling.ts";
import { applyFtsLocal, ftsKeepOut } from "./fts.ts";
import { executeSeed, planSeed } from "./seed.ts";

function applyStatements(file: string, statements: string[]): void {
	const db = new SqliteConnection(file);
	try {
		db.exec("PRAGMA foreign_keys = OFF");
		db.transaction(() => {
			for (const statement of statements) db.exec(statement);
			const broken = db.prepare("PRAGMA foreign_key_check").all();
			if (broken.length > 0)
				throw new Error(
					`The change leaves ${plural(broken.length, "row")} whose foreign key points at nothing; nothing was changed`,
				);
		}).immediate();
	} finally {
		db.close();
	}
}

async function pushSqlite(
	cwd: string,
	env: NodeJS.ProcessEnv,
	file: string,
	cur: SqliteSnapshot,
	fts: FtsDefinition[],
	review: ReviewDrops,
): Promise<void> {
	mkdirSync(dirname(file), { recursive: true });
	const keepOut = ftsKeepOut(file, fts);
	const db = new SqliteConnection(file);
	let plan: PushPlan | null;
	try {
		const rows = db.prepare<MasterRow>(MASTER_SQL).all();
		plan = await planPush(cwd, env, file, rows, keepOut, cur);
		if (plan)
			refuseResultCollisions(
				cwd,
				file,
				rows,
				holdsRegistry(rows)
					? db.prepare<{ name: string; hash: string }>(REGISTERED_SQL).all()
					: [],
				keepOut,
				plan,
				fts,
			);
		const count: Count = async (sql) =>
			db.prepare<{ n: number }>(sql).get()?.n ?? 0;
		if (plan) await approvePush(file, count, plan, review);
	} finally {
		db.close();
	}
	if (plan) applyStatements(file, plan.statements);
	applyFtsLocal(file, fts);
}

export function fileTooling(
	cwd: string,
	settings: SqliteSettings,
	env: NodeJS.ProcessEnv,
): DatabaseTooling {
	const file = resolve(cwd, env[settings.fileVar] || settings.path);
	const folder = migrationsDir(cwd, settings);
	return {
		target: () => file,
		push: (review) =>
			pushSchema(cwd, env, (cur, fts) =>
				pushSqlite(cwd, env, file, cur, fts, review),
			),
		generate: sqliteGenerator(cwd, settings, env),
		apply: async () => applySqliteMigrations(file, folder),
		async status() {
			if (!existsSync(file))
				return {
					target: `${file} does not exist yet`,
					lines: [],
					problem: null,
				};

			return migrationStatus(file, inspectSqliteMigrations(file, folder));
		},
		checks: sqliteChecks(cwd, settings, env),
		reset: (review) =>
			withMigrationLock(migrationLockPath(cwd), async () => {
				if (!existsSync(file)) return;
				const db = new SqliteConnection(file, { readOnly: true });
				let objects: StoredObject[];
				try {
					objects = db.prepare<StoredObject>(OBJECTS).all();
				} finally {
					db.close();
				}
				await review([
					`Reset deletes the SQLite file ${file} with ${describe(objects)}, and its -wal and -shm files.`,
					"Stop any server using it first. Nothing else is touched. Recovery: a copy of the file taken before this.",
				]);
				for (const suffix of ["", "-wal", "-shm"])
					rmSync(`${file}${suffix}`, { force: true });
			}),
		planSeed: ({ prune }) => planSeed(cwd, file, { prune, fresh: false }),
		executeSeed: (plan) => executeSeed(file, plan),
		async scratch({ dir }) {
			if (migrationFiles(folder).length === 0)
				throw new Error(NOTHING_COMMITTED);
			const scratch = join(dir, "database.sqlite");
			applySqliteMigrations(scratch, folder);
			const plan = await planSeed(cwd, scratch, { prune: true, fresh: true });
			if (plan) await executeSeed(scratch, plan);
			return { env: { [settings.fileVar]: scratch } };
		},
	};
}
