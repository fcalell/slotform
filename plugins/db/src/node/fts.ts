import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type Database from "better-sqlite3";
import {
	createsFtsTriggers,
	FTS_KEY_NAME,
	FTS_REGISTRY,
	type FtsDefinition,
	ftsConvergeStatements,
	ftsDropMigrationSql,
	ftsDropStatements,
	ftsMigrationSql,
	ftsResyncSql,
	ftsShadowTables,
} from "../fts.ts";
import { BUSY_TIMEOUT } from "../sqlite/pragmas.ts";
import { runCommand } from "./exec.ts";
import { migrationFiles } from "./layout.ts";
import { openSqlite } from "./sqlite.ts";

const LOADER = `
const [file, key] = process.argv.slice(1);
const mod = await import(file);
const defs = [];
for (const value of Object.values(mod)) {
	const def = value?.[Symbol.for(key)];
	if (def && !defs.includes(def)) defs.push(def);
}
process.stdout.write("\\n@@slotform-fts@@" + JSON.stringify(defs));
`;

export function loadFtsDefinitions(
	cwd: string,
	env: NodeJS.ProcessEnv,
): FtsDefinition[] {
	const schema = join(cwd, "src", "schema", "index.ts");
	if (!existsSync(schema)) return [];
	const { stdout } = runCommand(
		process.execPath,
		[
			"--input-type=module",
			"-e",
			LOADER,
			pathToFileURL(schema).href,
			FTS_KEY_NAME,
		],
		cwd,
		env,
	);
	const at = stdout.lastIndexOf("@@slotform-fts@@");
	if (at < 0) return [];
	return JSON.parse(
		stdout.slice(at + "@@slotform-fts@@".length),
	) as FtsDefinition[];
}

function assertUnique(defs: FtsDefinition[]): void {
	const seen = new Set<string>();
	for (const def of defs) {
		if (seen.has(def.name)) {
			throw new Error(`Two full-text indexes are named "${def.name}"`);
		}
		seen.add(def.name);
	}
}

export function migratedFts(migrationsDir: string): Map<string, string> {
	const state = new Map<string, string>();
	for (const file of migrationFiles(migrationsDir)) {
		const sql = readFileSync(join(migrationsDir, file), "utf-8");
		for (const [, name, hash] of sql.matchAll(
			/^-- slotform:fts (\S+) (\S+)$/gm,
		)) {
			if (name && hash) state.set(name, hash);
		}
		for (const [, name] of sql.matchAll(/^-- slotform:fts-drop (\S+)$/gm)) {
			if (name) state.delete(name);
		}
	}
	return state;
}

interface FtsMigration {
	name: string;
	sql: string;
}

export function pendingFtsMigrations(
	declared: FtsDefinition[],
	migrated: Map<string, string>,
): FtsMigration[] {
	assertUnique(declared);
	const out: FtsMigration[] = [];
	for (const def of declared) {
		const prior = migrated.get(def.name);
		if (prior === def.hash) continue;
		out.push({
			name: `fts_${def.name}`,
			sql: ftsMigrationSql(def, { replace: prior !== undefined }),
		});
	}
	const names = new Set(declared.map((d) => d.name));
	for (const name of migrated.keys()) {
		if (!names.has(name)) {
			out.push({ name: `fts_drop_${name}`, sql: ftsDropMigrationSql(name) });
		}
	}
	return out;
}

function rebuildAt(sql: string, table: string): number {
	const name = table.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return sql.search(
		new RegExp(`DROP TABLE (?:IF EXISTS )?[\`"\\[]?${name}[\`"\\]]?\\s*;`, "i"),
	);
}

export function resyncRecreatedContent(
	sql: string,
	declared: FtsDefinition[],
): string {
	let out = sql;
	for (const def of declared) {
		if (rebuildAt(sql, def.content) >= 0) {
			out = `${out.trimEnd()}\n--> statement-breakpoint\n${ftsResyncSql(def)}`;
		}
	}
	return out;
}

export function deadFtsTriggers(
	migrationsDir: string,
	declared: FtsDefinition[],
): Array<{ index: string; table: string; migration: string }> {
	const dead = new Map<string, string>();
	for (const file of migrationFiles(migrationsDir)) {
		const sql = readFileSync(join(migrationsDir, file), "utf-8");
		for (const def of declared) {
			const at = rebuildAt(sql, def.content);
			if (at >= 0) {
				if (createsFtsTriggers(sql.slice(at), def)) {
					dead.delete(def.name);
				} else dead.set(def.name, file);
			} else if (createsFtsTriggers(sql, def)) {
				dead.delete(def.name);
			}
		}
	}
	return declared.flatMap((def) => {
		const migration = dead.get(def.name);
		return migration
			? [{ index: def.name, table: def.content, migration }]
			: [];
	});
}

interface MasterRow {
	type: string;
	name: string;
	tbl_name: string;
	sql: string | null;
}

const isFts5 = (row: MasterRow | undefined): boolean =>
	row?.type === "table" &&
	/^CREATE VIRTUAL TABLE\b[\s\S]*\bUSING fts5\b/i.test(row.sql ?? "");

interface FtsState {
	collisions: string[];
	statements: string[];
	keepOut: string[];
}

function readFtsState(
	db: Database.Database,
	declared: FtsDefinition[],
): FtsState {
	const rows = db
		.prepare<[], MasterRow>(
			"SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'",
		)
		.all();
	const byName = new Map(rows.map((r) => [r.name, r]));
	const registered = new Map<string, string>(
		byName.get(FTS_REGISTRY)?.type === "table"
			? db
					.prepare<[], { name: string; hash: string }>(
						`SELECT name, hash FROM "${FTS_REGISTRY}"`,
					)
					.all()
					.map((r) => [r.name, r.hash])
			: [],
	);
	const owns = (name: string, def?: FtsDefinition): boolean => {
		const table = byName.get(name);
		if (!isFts5(table)) return false;
		return registered.has(name) || table?.sql === def?.create;
	};

	const collisions: string[] = [];
	const statements: string[] = [];
	const triggers = new Map(
		rows.flatMap((r) =>
			r.type === "trigger" && r.sql !== null ? [[r.name, r.sql] as const] : [],
		),
	);
	for (const def of declared) {
		const owned = owns(def.name, def);
		const table = byName.get(def.name);
		const found: string[] = [];
		if (table && !owned)
			found.push(
				`"${def.name}" is an existing ${table.type} this app's full-text index does not own`,
			);
		for (const shadow of ftsShadowTables(def.name)) {
			if (byName.has(shadow) && !owned)
				found.push(
					`"${shadow}" exists, and the index "${def.name}" would use that name for its own storage`,
				);
		}
		for (const trigger of def.triggers) {
			const existing = byName.get(trigger.name);
			if (!existing) continue;
			if (
				existing.type !== "trigger" ||
				!owned ||
				existing.tbl_name !== def.content
			)
				found.push(
					`"${trigger.name}" is an existing ${existing.type} on "${existing.tbl_name}" the index "${def.name}" does not own`,
				);
		}
		collisions.push(...found);
		if (found.length > 0) continue;
		statements.push(
			...ftsConvergeStatements(def, { table: table?.sql ?? null, triggers }),
		);
	}
	const names = new Set(declared.map((d) => d.name));
	for (const name of registered.keys()) {
		if (!names.has(name) && owns(name))
			statements.push(...ftsDropStatements(name));
	}
	const indexes = new Set([
		...rows.filter(isFts5).map((r) => r.name),
		...names,
	]);
	const keepOut = [
		FTS_REGISTRY,
		...[...indexes].flatMap((n) => [n, ...ftsShadowTables(n)]),
	];
	return { collisions, statements, keepOut };
}

function refuseCollisions(file: string, collisions: string[]): void {
	if (collisions.length === 0) return;
	throw new Error(
		[
			`Full-text indexes collide with what ${file} already holds; nothing was changed:`,
			...collisions.map((c) => `  - ${c}`),
			"Rename the index in src/schema, or move the other object out of the way yourself.",
		].join("\n"),
	);
}

export function ftsKeepOut(file: string, declared: FtsDefinition[]): string[] {
	assertUnique(declared);
	if (!existsSync(file))
		return [
			FTS_REGISTRY,
			...declared.flatMap((d) => [d.name, ...ftsShadowTables(d.name)]),
		];
	const db = openSqlite(file, { readonly: true });
	try {
		const state = readFtsState(db, declared);
		refuseCollisions(file, state.collisions);
		return state.keepOut;
	} finally {
		db.close();
	}
}

function verifyFts(db: Database.Database, declared: FtsDefinition[]): void {
	const triggers = new Map(
		db
			.prepare<[], { name: string; sql: string }>(
				"SELECT name, sql FROM sqlite_master WHERE type = 'trigger'",
			)
			.all()
			.map((r) => [r.name, r.sql]),
	);
	for (const def of declared) {
		const missing = def.triggers.filter((t) => triggers.get(t.name) !== t.sql);
		if (missing.length > 0)
			throw new Error(
				`The full-text index "${def.name}" lacks ${missing.map((t) => t.name).join(", ")} after it was applied`,
			);
		db.prepare(
			`INSERT INTO "${def.name}"("${def.name}", rank) VALUES ('integrity-check', 1)`,
		).run();
	}
}

export function applyFtsLocal(file: string, declared: FtsDefinition[]): void {
	assertUnique(declared);
	const db = openSqlite(file);
	try {
		db.pragma(BUSY_TIMEOUT);
		db.transaction(() => {
			const state = readFtsState(db, declared);
			refuseCollisions(file, state.collisions);
			for (const statement of state.statements) db.exec(statement);
			verifyFts(db, declared);
		}).immediate();
	} finally {
		db.close();
	}
}
