import { createRequire } from "node:module";
import type Database from "better-sqlite3";

export function openSqlite(
	file: string,
	options?: Database.Options,
): Database.Database {
	const Driver = createRequire(import.meta.url)(
		"better-sqlite3",
	) as typeof Database;
	return new Driver(file, options);
}
