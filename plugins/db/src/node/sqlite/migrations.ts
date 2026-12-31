import { randomUUID } from "node:crypto";
import { type FtsDefinition, ftsResyncStatements } from "../../fts.ts";
import type { SqliteFamily } from "../../types.ts";
import {
	migrationSql,
	migrationsDir,
	type NewMigration,
	newestSnapshot,
} from "../layout.ts";
import { generator, migrationChecks } from "../migrations.ts";
import { readSchema, readSchemaSnapshot } from "../schema.ts";
import { deadFtsTriggers, migratedFts, pendingFtsMigrations } from "./fts.ts";
import {
	dropLines,
	refuseNamespaceCollisions,
	type SchemaDrops,
	SQLITE,
	type SqliteSnapshot,
	schemaDrops,
	stagedChange,
} from "./snapshot.ts";

async function changeSql(
	prev: SqliteSnapshot,
	cur: SqliteSnapshot,
	resync: FtsDefinition[],
): Promise<{ sql: string; rebuilt: ReadonlySet<string> } | null> {
	const { statements, rebuilt } = await stagedChange(prev, cur);
	if (statements.length === 0) return null;
	return {
		sql: migrationSql([
			...statements,
			...resync
				.filter((def) => rebuilt.has(def.content))
				.flatMap(ftsResyncStatements),
		]),
		rebuilt,
	};
}

export function sqliteGenerator(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
	warningsFor?: (
		prev: SqliteSnapshot,
		rebuilt: ReadonlySet<string>,
		drops: SchemaDrops,
	) => string[],
) {
	return generator(cwd, options, SQLITE, async (prev, dir) => {
		const adds: NewMigration<SqliteSnapshot>[] = [];
		const { snapshot: cur, fts } = readSchemaSnapshot<SqliteSnapshot>(
			cwd,
			env,
			"sqlite",
		);
		refuseNamespaceCollisions(cur, fts);
		const migrated = migratedFts(dir);
		const change = await changeSql(
			prev,
			cur,
			fts.filter((def) => migrated.get(def.name) === def.hash),
		);

		let dropped: string[] = [];
		let warnings: string[] = [];
		if (change !== null) {
			const drops = schemaDrops(prev, cur);
			dropped = dropLines(drops);
			warnings = warningsFor?.(prev, change.rebuilt, drops) ?? [];
			adds.push({ name: "schema", sql: change.sql, snapshot: cur });
		}
		for (const pending of pendingFtsMigrations(fts, migrated))
			adds.push({
				name: pending.name,
				sql: `${pending.sql.trimEnd()}\n`,
				snapshot: { ...cur, id: randomUUID() },
			});

		return { adds, dropped, warnings };
	});
}

export function sqliteChecks(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
) {
	return migrationChecks(
		cwd,
		options,
		"sqlite",
		async () => {
			const dir = migrationsDir(cwd, options);
			const { snapshot: cur, fts } = readSchemaSnapshot<SqliteSnapshot>(
				cwd,
				env,
				"sqlite",
			);
			return (
				(await stagedChange(newestSnapshot(dir, SQLITE), cur)).statements
					.length > 0 || pendingFtsMigrations(fts, migratedFts(dir)).length > 0
			);
		},
		async (dir) => {
			const { applySqliteMigrations } = await import("../../sqlite/migrate.ts");
			applySqliteMigrations(":memory:", dir);
		},
		{
			problem: "full-text triggers",
			code: "DB_FTS_TRIGGERS",
			pass: "Full-text indexes keep their triggers.",
			run() {
				const dead = deadFtsTriggers(
					migrationsDir(cwd, options),
					readSchema(cwd, env, { dialect: "sqlite", snapshot: false })?.fts ??
						[],
				);
				if (dead.length === 0) return null;
				return [
					"A migration rebuilds a table with a full-text index and leaves it without its triggers, so writes stop reaching the index:",
					...dead.map(
						(d) =>
							`  - ${d.migration} rebuilds "${d.table}"; the triggers of "${d.index}" are not created again`,
					),
					"",
					"Append the resync that `slotform db generate` writes after a rebuild to that migration: DROP TRIGGER IF EXISTS and CREATE TRIGGER for `<index>_ai`, `_ad` and `_au` (copy them from the index's `fts_<index>` migration), then INSERT INTO `<index>`(`<index>`) VALUES ('rebuild').",
					"Do not edit a migration already applied to a database you keep: add a new custom migration (`slotform db generate --custom`) with the same statements.",
				].join("\n");
			},
		},
	);
}
