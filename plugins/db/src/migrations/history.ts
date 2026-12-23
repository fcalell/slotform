import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const HISTORY_TABLE = "__drizzle_migrations";

const BREAKPOINT = "--> statement-breakpoint";

export type MigrationDialect = "sqlite" | "postgresql";

export interface Migration {
	tag: string;
	when: number;
	hash: string;
	statements: string[];
}

export class MigrationSetError extends Error {
	constructor(folder: string, problems: string[]) {
		super(
			[
				`The migrations in ${folder} are not a complete ordered set:`,
				...problems.map((p) => `  - ${p}`),
			].join("\n"),
		);
		this.name = "MigrationSetError";
	}
}

interface JournalEntry {
	idx: number;
	when: number;
	tag: string;
}

interface Journal {
	dialect?: string;
	entries?: JournalEntry[];
}

function readJournal(folder: string): Journal | null {
	const path = join(folder, "meta", "_journal.json");
	if (!existsSync(path)) return null;
	return JSON.parse(readFileSync(path, "utf-8")) as Journal;
}

export function migrationSetProblems(
	folder: string,
	dialect: MigrationDialect,
): string[] {
	const journal = readJournal(folder);
	if (journal === null)
		return [
			"meta/_journal.json is missing: run `slotform db generate`, commit what it writes and build again, or restore the folder from version control",
		];
	if (journal.dialect !== dialect)
		return [
			`its journal is ${journal.dialect}'s and the app's database is ${dialect}'s: delete the folder and run \`slotform db generate\` for a new database`,
		];
	const entries = journal.entries ?? [];
	const problems: string[] = [];
	const tags = new Set<string>();
	entries.forEach((entry, at) => {
		if (entry.idx !== at)
			problems.push(`journal entry ${at} carries idx ${entry.idx}`);
		const previous = entries[at - 1];
		if (previous && !(entry.when > previous.when))
			problems.push(
				`${entry.tag} is not newer than ${previous.tag}: history is ordered by its time`,
			);
		tags.add(`${entry.tag}.sql`);
		const file = join(folder, `${entry.tag}.sql`);
		if (!existsSync(file)) problems.push(`${entry.tag}.sql is missing`);
		else if (splitStatements(readFileSync(file, "utf-8")).length === 0)
			problems.push(`${entry.tag}.sql has no statement`);
	});
	const files = existsSync(folder) ? readdirSync(folder) : [];
	for (const file of files.filter((f) => f.endsWith(".sql")).sort()) {
		if (!tags.has(file)) problems.push(`${file} is not in the journal`);
	}
	return problems;
}

export function splitStatements(sql: string): string[] {
	return sql
		.split(BREAKPOINT)
		.map((s) => s.trim())
		.filter((s) => s.replace(/^--.*$/gm, "").trim() !== "");
}

/** Reads a drizzle migrations folder as an ordered set, refusing another dialect's, a missing journal, a missing, empty or unlisted `.sql` file, or entries out of order. */
export function readMigrations(
	folder: string,
	dialect: MigrationDialect,
): Migration[] {
	const problems = migrationSetProblems(folder, dialect);
	if (problems.length > 0) throw new MigrationSetError(folder, problems);
	return (readJournal(folder)?.entries ?? []).map((entry) => {
		const sql = readFileSync(join(folder, `${entry.tag}.sql`), "utf-8");
		return {
			tag: entry.tag,
			when: entry.when,
			hash: createHash("sha256").update(sql).digest("hex"),
			statements: splitStatements(sql),
		};
	});
}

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

/** A database the migrations cannot be applied to; `state` is where it stood. Nothing was changed. */
export class MigrationRefused extends Error {
	readonly state: MigrationState;
	constructor(target: string, message: string, state: MigrationState) {
		super(`${target}: ${message}`);
		this.name = "MigrationRefused";
		this.state = state;
	}
}

export interface HistoryRow {
	hash: string;
	created_at: number | string;
}

export function compareHistory(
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
