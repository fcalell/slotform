import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import {
	compareHistory,
	HISTORY_TABLE,
	type HistoryRow,
	MigrationRefused,
	type MigrationRun,
	type MigrationState,
	readMigrations,
} from "../migrations/history.ts";
import { BUSY_TIMEOUT, WAL } from "./pragmas.ts";

function historyTableExists(db: Database.Database): boolean {
	return (
		db
			.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
			.get(HISTORY_TABLE) !== undefined
	);
}

function readHistory(db: Database.Database): HistoryRow[] {
	if (!historyTableExists(db)) return [];
	return db
		.prepare<[], HistoryRow>(
			`SELECT hash, created_at FROM "${HISTORY_TABLE}" ORDER BY created_at, rowid`,
		)
		.all();
}

/** Reads, without writing, where the SQLite `file` stands against the migrations `folder`. A missing file has applied nothing. */
export function inspectSqliteMigrations(
	file: string,
	folder: string,
): MigrationState {
	const migrations = readMigrations(folder, "sqlite");
	if (!existsSync(file)) return compareHistory(migrations, []);
	const db = new Database(file, { readonly: true, fileMustExist: true });
	try {
		db.pragma(BUSY_TIMEOUT);
		return compareHistory(migrations, readHistory(db));
	} finally {
		db.close();
	}
}

/**
 * Applies the pending migrations of `folder` to the SQLite `file` as one transaction that holds the
 * database's write lock from reading its history to commit, so a second process waits and then
 * finds the work done. Foreign keys are off while it runs, as SQLite's table rebuild requires, and
 * checked before commit. A history that is not a prefix of the folder refuses before any change.
 */
export function applySqliteMigrations(
	file: string,
	folder: string,
): MigrationRun {
	const migrations = readMigrations(folder, "sqlite");
	if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
	const db = new Database(file);
	try {
		db.pragma(WAL);
		db.pragma(BUSY_TIMEOUT);
		db.pragma("foreign_keys = OFF");
		try {
			db.exec("BEGIN IMMEDIATE");
		} catch (err) {
			if (err instanceof Error && "code" in err && err.code === "SQLITE_BUSY")
				throw new MigrationRefused(
					file,
					"another process holds the database's write lock (a migration or a server writing); nothing was changed. Run again once it finishes: the database is read again then.",
					compareHistory(migrations, readHistory(db)),
				);
			throw err;
		}
		try {
			const before = compareHistory(migrations, readHistory(db));
			if (before.divergence !== null)
				throw new MigrationRefused(file, before.divergence, before);
			if (before.pending.length === 0) {
				db.exec("COMMIT");
				return { before, ran: [] };
			}
			db.exec(
				`CREATE TABLE IF NOT EXISTS "${HISTORY_TABLE}" (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric)`,
			);
			const record = db.prepare(
				`INSERT INTO "${HISTORY_TABLE}" ("hash", "created_at") VALUES (?, ?)`,
			);
			for (const migration of migrations.slice(before.applied.length)) {
				for (const statement of migration.statements) {
					try {
						db.exec(statement);
					} catch (err) {
						const why = err instanceof Error ? err.message : String(err);
						throw new MigrationRefused(
							file,
							`${migration.tag} failed (${why}); nothing of this run was applied`,
							before,
						);
					}
				}
				record.run(migration.hash, migration.when);
			}
			const broken = db.prepare("PRAGMA foreign_key_check").all();
			if (broken.length > 0)
				throw new MigrationRefused(
					file,
					`the migrations leave ${broken.length} row(s) whose foreign key points at nothing; nothing of this run was applied`,
					before,
				);
			db.exec("COMMIT");
			return { before, ran: before.pending };
		} catch (err) {
			if (db.inTransaction) db.exec("ROLLBACK");
			throw err;
		}
	} finally {
		db.close();
	}
}

export type {
	MigrationRun,
	MigrationState,
} from "../migrations/history.ts";
export { MigrationRefused } from "../migrations/history.ts";
