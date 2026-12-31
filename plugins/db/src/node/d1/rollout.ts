import type { D1Settings } from "../../types.ts";
import { migrationsDir, readJournal, readSnapshot } from "../layout.ts";
import {
	dropLines,
	EMPTY_SNAPSHOT,
	type SqliteSnapshot,
	schemaDrops,
} from "../sqlite/snapshot.ts";
export function committedDrops(
	cwd: string,
	options: D1Settings,
): Map<string, string[]> {
	const dir = migrationsDir(cwd, options);
	const entries = readJournal(dir) ?? [];
	const drops = new Map<string, string[]>();
	for (const [at, entry] of entries.entries()) {
		const prevEntry = entries[at - 1];
		const prev = prevEntry
			? readSnapshot<SqliteSnapshot>(dir, prevEntry)
			: EMPTY_SNAPSHOT;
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
	options: D1Settings,
	applied: number,
): string | null {
	const dir = migrationsDir(cwd, options);
	const entries = readJournal(dir) ?? [];
	const live = entries[applied - 1];
	const last = entries.at(-1);
	if (!live || !last) return null;
	const before = readSnapshot<SqliteSnapshot>(dir, live);
	const after = readSnapshot<SqliteSnapshot>(dir, last);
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
