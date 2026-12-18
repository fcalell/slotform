import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ResolvedDbOptions } from "../types.ts";

export const DB_KIT_DIR = ".db-kit";

export function migrationsDir(cwd: string, options: ResolvedDbOptions): string {
	return join(cwd, options.migrations);
}

/** The `.sql` files of a migrations directory, by name (drizzle-kit's tags sort in journal order); none when the directory is missing. */
export function migrationFiles(dir: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((f) => f.endsWith(".sql"))
		.sort();
}

interface JournalEntry {
	idx: number;
	tag: string;
}

/** drizzle-kit's journal entries of a migrations directory, in `idx` order; null without a journal. */
export function readJournal(dir: string): JournalEntry[] | null {
	const path = join(dir, "meta", "_journal.json");
	if (!existsSync(path)) return null;
	const journal = JSON.parse(readFileSync(path, "utf-8")) as {
		entries?: JournalEntry[];
	};
	return [...(journal.entries ?? [])].sort((a, b) => a.idx - b.idx);
}

export interface Snapshot {
	tables?: Record<
		string,
		{ columns?: Record<string, { name?: string } | undefined> }
	>;
	views?: Record<string, unknown>;
}

const snapshotPath = (dir: string, entry: JournalEntry): string =>
	join(dir, "meta", `${entry.tag.split("_")[0]}_snapshot.json`);

export function readSnapshot(dir: string, entry: JournalEntry): Snapshot {
	const path = snapshotPath(dir, entry);
	if (!existsSync(path))
		throw new Error(
			`${entry.tag} has no snapshot (meta/${entry.tag.split("_")[0]}_snapshot.json): the migration set is incomplete`,
		);
	return JSON.parse(readFileSync(path, "utf-8")) as Snapshot;
}

export function missingSnapshots(dir: string): string[] {
	return (readJournal(dir) ?? []).flatMap((entry) =>
		existsSync(snapshotPath(dir, entry))
			? []
			: [`${entry.tag} has no snapshot in meta/`],
	);
}

/** The newest journal entry's snapshot; empty where there is none. */
export function newestSnapshot(dir: string): Snapshot {
	const newest = readJournal(dir)?.at(-1);
	return newest ? readSnapshot(dir, newest) : {};
}
