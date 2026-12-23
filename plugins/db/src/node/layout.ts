import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	renameSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { MigrationDialect } from "../migrations/history.ts";
import type { SqliteSnapshot } from "./schema.ts";

interface Chained {
	id: string;
	prevId: string;
}

/** How a dialect's migrations folder is written: its journal's dialect, its entries' version and the empty schema its first migration starts from. */
export interface FolderFormat<S extends Chained> {
	dialect: MigrationDialect;
	version: string;
	empty: S;
}

export const DB_KIT_DIR = ".db-kit";

const BREAKPOINT = "\n--> statement-breakpoint\n";

export function migrationsDir(
	cwd: string,
	options: { migrations: string },
): string {
	return join(cwd, options.migrations);
}

/** The `.sql` files of a migrations directory, by name (their tags sort in journal order); none when the directory is missing. */
export function migrationFiles(dir: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((f) => f.endsWith(".sql"))
		.sort();
}

interface JournalEntry {
	idx: number;
	version: string;
	when: number;
	tag: string;
	breakpoints: boolean;
}

interface Journal {
	version: string;
	dialect: string;
	entries: JournalEntry[];
}

const journalPath = (dir: string): string => join(dir, "meta", "_journal.json");

function readJournalFile(dir: string): Journal | null {
	const path = journalPath(dir);
	if (!existsSync(path)) return null;
	return JSON.parse(readFileSync(path, "utf-8")) as Journal;
}

/** The journal entries of a migrations directory, in `idx` order; null without a journal. */
export function readJournal(dir: string): JournalEntry[] | null {
	const journal = readJournalFile(dir);
	if (journal === null) return null;
	return [...(journal.entries ?? [])].sort((a, b) => a.idx - b.idx);
}

const snapshotPath = (dir: string, tag: string): string =>
	join(dir, "meta", `${tag.split("_")[0]}_snapshot.json`);

export function readSnapshot<S extends Chained = SqliteSnapshot>(
	dir: string,
	entry: Pick<JournalEntry, "tag">,
): S {
	const path = snapshotPath(dir, entry.tag);
	if (!existsSync(path))
		throw new Error(
			`${entry.tag} has no snapshot (meta/${entry.tag.split("_")[0]}_snapshot.json): the migration set is incomplete`,
		);
	return JSON.parse(readFileSync(path, "utf-8")) as S;
}

export function missingSnapshots(dir: string): string[] {
	return (readJournal(dir) ?? []).flatMap((entry) =>
		existsSync(snapshotPath(dir, entry.tag))
			? []
			: [`${entry.tag} has no snapshot in meta/`],
	);
}

/** The newest journal entry's snapshot; the empty schema where there is none. */
export function newestSnapshot<S extends Chained>(
	dir: string,
	{ empty }: FolderFormat<S>,
): S {
	const newest = readJournal(dir)?.at(-1);
	return newest ? readSnapshot<S>(dir, newest) : empty;
}

/** A migration to append: its name, its SQL, and the schema it leaves. */
export interface NewMigration<S> {
	name: string;
	sql: string;
	snapshot: S;
}

export const migrationSql = (statements: string[]): string =>
	`${statements.join(BREAKPOINT)}\n`;

function writeStaged(path: string, content: string): () => void {
	const staged = `${path}.staged`;
	writeFileSync(staged, content, "utf-8");
	return () => renameSync(staged, path);
}

/** Appends migrations to the journal of `dir`: each one's SQL, snapshot and journal entry are written beside their places first and moved in together, the journal last, so an interruption leaves at most files the journal does not list, which the set check names. Returns each migration's file name. */
export function appendMigrations<S extends Chained>(
	dir: string,
	adds: NewMigration<S>[],
	format: FolderFormat<S>,
): string[] {
	mkdirSync(join(dir, "meta"), { recursive: true });
	const journal = readJournalFile(dir) ?? {
		version: "7",
		dialect: format.dialect,
		entries: [],
	};
	const entries = [...journal.entries];
	const moves: Array<() => void> = [];
	const names: string[] = [];
	let previous = entries.at(-1);
	let prevId = previous ? readSnapshot(dir, previous).id : format.empty.id;
	for (const add of adds) {
		const idx = entries.length;
		const tag = `${String(idx).padStart(4, "0")}_${add.name}`;
		const when = Math.max(Date.now(), (previous?.when ?? 0) + 1);
		const snapshot = { ...add.snapshot, prevId };
		moves.push(
			writeStaged(join(dir, `${tag}.sql`), add.sql),
			writeStaged(
				snapshotPath(dir, tag),
				`${JSON.stringify(snapshot, null, 2)}\n`,
			),
		);
		previous = { idx, version: format.version, when, tag, breakpoints: true };
		entries.push(previous);
		prevId = snapshot.id;
		names.push(`${tag}.sql`);
	}
	moves.push(
		writeStaged(
			journalPath(dir),
			`${JSON.stringify({ ...journal, entries }, null, 2)}\n`,
		),
	);
	for (const move of moves) move();
	return names;
}
