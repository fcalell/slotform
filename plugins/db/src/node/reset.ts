import { existsSync, rmSync } from "node:fs";
import type { SqliteFamily } from "../types.ts";
import { d1All, d1Transaction, withLocalD1 } from "./local-d1.ts";
import { migrationLockPath, withMigrationLock } from "./lock.ts";
import { sqliteFile } from "./push.ts";
import { openSqlite } from "./sqlite.ts";

interface StoredObject {
	type: string;
	name: string;
	sql: string | null;
}

const OBJECTS =
	"SELECT type, name, sql FROM sqlite_master WHERE type IN ('table', 'view', 'trigger') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'";

function describe(objects: StoredObject[]): string {
	const tables = objects.filter((o) => o.type === "table").length;
	return `${tables} table(s), ${objects.length - tables} view(s) and trigger(s)`;
}

const q = (name: string): string => `"${name.replace(/"/g, '""')}"`;

function dropStatements(objects: StoredObject[]): string[] {
	const rank = (o: StoredObject): number =>
		o.type === "trigger"
			? 0
			: o.type === "view"
				? 1
				: /^CREATE VIRTUAL TABLE/i.test(o.sql ?? "")
					? 2
					: 3;
	return [...objects]
		.sort((a, b) => rank(a) - rank(b))
		.map((o) => `DROP ${o.type.toUpperCase()} IF EXISTS ${q(o.name)}`);
}

export async function resetLocal(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
	approve: (plan: string[]) => Promise<boolean>,
): Promise<boolean> {
	return withMigrationLock(migrationLockPath(cwd), async () => {
		if (options.dialect === "sqlite") {
			const file = sqliteFile(cwd, options, env);
			if (!existsSync(file)) return true;
			const db = openSqlite(file, { readonly: true });
			let objects: StoredObject[];
			try {
				objects = db.prepare<[], StoredObject>(OBJECTS).all();
			} finally {
				db.close();
			}
			const ok = await approve([
				`Reset deletes the SQLite file ${file} with ${describe(objects)}, and its -wal and -shm files.`,
				"Stop any server using it first. Nothing else is touched. Recovery: a copy of the file taken before this.",
			]);
			if (!ok) return false;
			for (const suffix of ["", "-wal", "-shm"])
				rmSync(`${file}${suffix}`, { force: true });
			return true;
		}
		const objects = await withLocalD1(
			cwd,
			options.persist,
			options.binding,
			(db) => d1All<StoredObject>(db, OBJECTS),
		);
		if (objects.length === 0) return true;
		const ok = await approve([
			`Reset drops every object of the local D1 ${options.databaseId}: ${describe(objects)}.`,
			"Other local Worker state (other databases, KV, R2, Durable Objects) is untouched. Recovery: none once dropped.",
		]);
		if (!ok) return false;
		await withLocalD1(cwd, options.persist, options.binding, async (db) => {
			const now = await d1All<StoredObject>(db, OBJECTS);
			if (JSON.stringify(now) !== JSON.stringify(objects))
				throw new Error(
					"The local D1 changed since this reset was reviewed: nothing was dropped. Review it again.",
				);
			await d1Transaction(db, dropStatements(objects));
		});
		return true;
	});
}
