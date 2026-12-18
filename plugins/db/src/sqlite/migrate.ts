import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { HISTORY_TABLE, type Migration, readMigrations } from "./history.ts";
import { BUSY_TIMEOUT, WAL } from "./pragmas.ts";

/** A database's place in a migrations folder: the tags it has applied, the tags still pending, and why it cannot advance when its history is not a prefix of the folder. */
export interface MigrationState {
	applied: string[];
	pending: string[];
	divergence: string | null;
}

/** The outcome of an apply: the state the database was found in and the tags this run applied. */
export interface MigrationRun {
	before: MigrationState;
	ran: string[];
}

export class MigrationRefused extends Error {
	readonly state: MigrationState;
	constructor(file: string, message: string, state: MigrationState) {
		super(`${file}: ${message}`);
		this.name = "MigrationRefused";
		this.state = state;
	}
}

interface HistoryRow {
	hash: string;
	created_at: number | string;
}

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

function compare(
	migrations: Migration[],
	history: HistoryRow[],
): MigrationState {
	const tags = migrations.map((m) => m.tag);
	for (const [at, row] of history.entries()) {
		const migration = migrations[at];
		if (!migration) {
			return {
				applied: tags,
				pending: [],
				divergence: `the database records ${history.length} applied migrations and this release has ${migrations.length}: it was migrated by a newer or different release`,
			};
		}
		if (Number(row.created_at) !== migration.when) {
			return {
				applied: tags.slice(0, at),
				pending: [],
				divergence: `applied migration ${at + 1} is not ${migration.tag}: the database followed a different history`,
			};
		}
		if (row.hash !== migration.hash) {
			return {
				applied: tags.slice(0, at),
				pending: [],
				divergence: `${migration.tag} changed after the database applied it`,
			};
		}
	}
	return {
		applied: tags.slice(0, history.length),
		pending: tags.slice(history.length),
		divergence: null,
	};
}

/** Reads, without writing, where the SQLite `file` stands against the migrations `folder`. A missing file has applied nothing. */
export function inspectSqliteMigrations(
	file: string,
	folder: string,
): MigrationState {
	const migrations = readMigrations(folder);
	if (!existsSync(file)) return compare(migrations, []);
	const db = new Database(file, { readonly: true, fileMustExist: true });
	try {
		db.pragma(BUSY_TIMEOUT);
		return compare(migrations, readHistory(db));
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
	const migrations = readMigrations(folder);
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
					compare(migrations, readHistory(db)),
				);
			throw err;
		}
		try {
			const before = compare(migrations, readHistory(db));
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
