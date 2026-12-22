import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const HISTORY_TABLE = "__drizzle_migrations";

const BREAKPOINT = "--> statement-breakpoint";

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

export function readJournalEntries(folder: string): JournalEntry[] | null {
	const path = join(folder, "meta", "_journal.json");
	if (!existsSync(path)) return null;
	const journal = JSON.parse(readFileSync(path, "utf-8")) as {
		entries?: JournalEntry[];
	};
	return journal.entries ?? [];
}

export function migrationSetProblems(folder: string): string[] {
	const entries = readJournalEntries(folder);
	if (entries === null)
		return [
			"meta/_journal.json is missing: run `slotform db generate`, commit what it writes and build again, or restore the folder from version control",
		];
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

/** Reads a drizzle migrations folder as an ordered set, refusing a missing journal, a missing, empty or unlisted `.sql` file, or entries out of order. */
export function readMigrations(folder: string): Migration[] {
	const problems = migrationSetProblems(folder);
	if (problems.length > 0) throw new MigrationSetError(folder, problems);
	return (readJournalEntries(folder) ?? []).map((entry) => {
		const sql = readFileSync(join(folder, `${entry.tag}.sql`), "utf-8");
		return {
			tag: entry.tag,
			when: entry.when,
			hash: createHash("sha256").update(sql).digest("hex"),
			statements: splitStatements(sql),
		};
	});
}
