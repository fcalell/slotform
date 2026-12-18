import { createHash, createHmac, randomUUID } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { LOCAL_PERSIST } from "@slotform/cloudflare";
import { type FtsDefinition, ftsResyncStatements } from "../fts.ts";
import {
	HISTORY_TABLE,
	migrationSetProblems,
	splitStatements,
} from "../sqlite/history.ts";
import type { MigrationRun } from "../sqlite/migrate.ts";
import { BUSY_TIMEOUT } from "../sqlite/pragmas.ts";
import type { ResolvedDbOptions } from "../types.ts";
import { assertSqliteDriver, introspectSqlite } from "./drizzle-kit.ts";
import {
	applyFtsLocal,
	ftsKeepOut,
	migratedFts,
	pendingFtsMigrations,
} from "./fts.ts";
import {
	appendMigrations,
	migrationSql,
	migrationsDir,
	type NewMigration,
	newestSnapshot,
} from "./layout.ts";
import { migrationLockPath, withMigrationLock } from "./lock.ts";
import {
	dropLines,
	expressionIndexSql,
	readSchemaSnapshot,
	refuseNamespaceCollisions,
	type SchemaDrops,
	type SqliteSnapshot,
	schemaDrops,
	stagedChange,
} from "./schema.ts";
import { openSqlite } from "./sqlite.ts";
import { executeSql, MIGRATIONS_TABLE, migrationsApply } from "./wrangler.ts";

const CUSTOM_SQL = "-- Custom migration: write its SQL below.\n";

export function sqliteFile(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): string {
	const named = scratch ?? env[options.fileVar];
	const file = named ? named : options.path;
	if (!file) {
		throw new Error(
			`No sqlite file: set ${options.fileVar} or the \`path\` option of db()`,
		);
	}
	return resolve(cwd, file);
}

export function localTarget(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
): string {
	return options.dialect === "sqlite"
		? sqliteFile(cwd, options, env)
		: "the local D1";
}

function sqliteLocalUrl(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): string {
	const url = sqliteFile(cwd, options, env, scratch);
	mkdirSync(dirname(url), { recursive: true });
	return url;
}

const MINIFLARE_D1_DIR = `${LOCAL_PERSIST}/v3/d1/miniflare-D1DatabaseObject`;

function miniflareD1Path(cwd: string, databaseId: string): string {
	const key = createHash("sha256")
		.update("miniflare-D1DatabaseObject")
		.digest();
	const nameHmac = createHmac("sha256", key)
		.update(databaseId)
		.digest()
		.subarray(0, 16);
	const hmac = createHmac("sha256", key)
		.update(nameHmac)
		.digest()
		.subarray(0, 16);
	const id = Buffer.concat([nameHmac, hmac]).toString("hex");
	return join(cwd, MINIFLARE_D1_DIR, `${id}.sqlite`);
}

function ensureMiniflareD1(
	cwd: string,
	databaseId: string,
	binding: string,
	env: NodeJS.ProcessEnv,
): string {
	const path = miniflareD1Path(cwd, databaseId);
	if (existsSync(path)) return path;
	executeSql(cwd, binding, { kind: "local" }, "SELECT 1", env);
	if (!existsSync(path)) {
		throw new Error(
			"Could not materialize the local D1 database. Run `slotform dev` once, then retry.",
		);
	}
	return path;
}

interface Stored {
	sql: ReadonlyMap<string, string>;
	expressionIndexes: ReadonlyMap<string, string>;
}

async function readStored(file: string, cur: SqliteSnapshot): Promise<Stored> {
	const db = openSqlite(file, { readonly: true });
	try {
		const rows = db
			.prepare<[], { name: string; sql: string }>(
				"SELECT name, sql FROM sqlite_master WHERE type IN ('table', 'index') AND sql IS NOT NULL",
			)
			.all();
		return {
			sql: new Map(rows.map((row) => [row.name, row.sql])),
			expressionIndexes: await expressionIndexSql(cur),
		};
	} finally {
		db.close();
	}
}

const QUOTES: Record<string, string> = {
	"'": "'",
	'"': '"',
	"`": "`",
	"[": "]",
};

function checkBody(sql: string, name: string): string | null {
	const head = `CONSTRAINT "${name}" CHECK(`;
	const from = sql.indexOf(head);
	if (from < 0) return null;
	const start = from + head.length;
	let depth = 1;
	for (let at = start; at < sql.length; at++) {
		const char = sql[at] ?? "";
		const close = QUOTES[char];
		if (close !== undefined) {
			at = sql.indexOf(close, at + 1);
			if (at < 0) return null;
		} else if (char === "(") depth++;
		else if (char === ")" && --depth === 0) return sql.slice(start, at);
	}
	return null;
}

function forDiff(
	introspected: SqliteSnapshot,
	cur: SqliteSnapshot,
	stored: Stored,
): SqliteSnapshot {
	const key = (fk: {
		tableTo: string;
		columnsFrom: string[];
		columnsTo: string[];
		onDelete?: string;
		onUpdate?: string;
	}) =>
		JSON.stringify([
			fk.tableTo,
			fk.columnsFrom,
			fk.columnsTo,
			fk.onDelete ?? "no action",
			fk.onUpdate ?? "no action",
		]);
	const asDeclared = new Set(
		[...stored.expressionIndexes]
			.filter(([index, create]) => `${stored.sql.get(index)};` === create)
			.map(([index]) => index),
	);
	const checks = new Set([
		...Object.values(introspected.tables).flatMap((table) =>
			Object.keys(table.checkConstraints),
		),
		...Object.values(cur.tables).flatMap((table) =>
			Object.keys(table.checkConstraints),
		),
	]);
	const tables: SqliteSnapshot["tables"] = {};
	for (const [name, table] of Object.entries(introspected.tables)) {
		const declared = new Map(
			Object.values(cur.tables[name]?.foreignKeys ?? {}).map((fk) => [
				key(fk),
				fk.name,
			]),
		);
		const indexes = cur.tables[name]?.indexes ?? {};
		const create = stored.sql.get(name) ?? "";
		tables[name] = {
			...table,
			indexes: Object.fromEntries(
				Object.entries(table.indexes).map(([index, def]) => [
					index,
					(asDeclared.has(index) ? indexes[index] : undefined) ?? def,
				]),
			),
			foreignKeys: Object.fromEntries(
				Object.values(table.foreignKeys).map((fk) => {
					const named = declared.get(key(fk)) ?? fk.name;
					return [named, { ...fk, name: named }];
				}),
			),
			checkConstraints: Object.fromEntries(
				[...checks].flatMap((check) => {
					const value = checkBody(create, check);
					return value === null ? [] : [[check, { name: check, value }]];
				}),
			),
		};
	}
	const internal = Object.fromEntries(
		[...asDeclared].flatMap((index) => {
			const held = cur.internal?.indexes?.[index];
			return held ? [[index, held]] : [];
		}),
	);
	return {
		...introspected,
		tables,
		internal: {
			indexes: { ...introspected.internal?.indexes, ...internal },
		},
	};
}

async function changeSql(
	prev: SqliteSnapshot,
	cur: SqliteSnapshot,
	resync: FtsDefinition[],
): Promise<string | null> {
	const { statements, rebuilt } = await stagedChange(prev, cur);
	if (statements.length === 0) return null;
	return migrationSql([
		...statements,
		...resync
			.filter((def) => rebuilt.has(def.content))
			.flatMap(ftsResyncStatements),
	]);
}

const plural = (n: number, one: string): string =>
	`${n} ${one}${n === 1 ? "" : "s"}`;

function countLosses(file: string, drops: SchemaDrops): string[] {
	const db = openSqlite(file, { readonly: true });
	try {
		const count = (sql: string): number =>
			db.prepare<[], { n: number }>(sql).get()?.n ?? 0;
		return [
			...drops.tables.map(
				(t) =>
					`drops the table "${t}" and its ${plural(count(`SELECT count(*) AS n FROM ${ident(t)}`), "row")}`,
			),
			...drops.columns.map(
				({ table, column }) =>
					`drops the column "${column}" of "${table}" and its ${plural(count(`SELECT count(*) AS n FROM ${ident(table)} WHERE ${ident(column)} IS NOT NULL`), "value")}`,
			),
			...drops.views.map((v) => `drops the view "${v}"`),
		];
	} finally {
		db.close();
	}
}

const ident = (name: string): string => `"${name.replace(/"/g, '""')}"`;

function applyStatements(file: string, statements: string[]): void {
	const db = openSqlite(file);
	try {
		db.pragma(BUSY_TIMEOUT);
		db.pragma("foreign_keys = OFF");
		db.transaction(() => {
			for (const statement of statements) db.exec(statement);
			const broken = db.prepare("PRAGMA foreign_key_check").all();
			if (broken.length > 0)
				throw new Error(
					`The change leaves ${plural(broken.length, "row")} whose foreign key points at nothing; nothing was changed`,
				);
		}).immediate();
	} finally {
		db.close();
	}
}

/** The review of a change that drops: the lines that describe it, and whether to go ahead. */
export type ReviewDrops = (plan: string[]) => Promise<boolean>;

/**
 * Brings the local database to `src/schema` directly, without a migration: reads what the database
 * holds, derives the change in stages (never asking about a rename), and applies it in one
 * transaction with its foreign keys checked. A change that drops a table, a column or a view is
 * shown with what it removes and goes ahead only when `review` approves it. Returns false when
 * the review declined.
 */
export async function pushSchemaLocal(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	review: ReviewDrops,
): Promise<boolean> {
	assertSqliteDriver();
	return withMigrationLock(migrationLockPath(cwd), async () => {
		const file =
			options.dialect === "d1"
				? ensureMiniflareD1(cwd, options.databaseId ?? "", options.binding, env)
				: sqliteLocalUrl(cwd, options, env);
		const { snapshot: cur, fts } = readSchemaSnapshot(cwd, env);
		refuseNamespaceCollisions(cur, fts);
		const keepOut = ftsKeepOut(file, fts);
		const held = forDiff(
			introspectSqlite(
				cwd,
				file,
				[MIGRATIONS_TABLE, HISTORY_TABLE, ...keepOut],
				env,
			),
			cur,
			await readStored(file, cur),
		);
		const sql = await changeSql(held, cur, []);
		if (sql !== null) {
			const losses = countLosses(file, schemaDrops(held, cur));
			const statements = splitStatements(sql);
			if (
				losses.length > 0 &&
				!(await review([
					`Push src/schema to ${file}:`,
					...losses.map((l) => `  - ${l}`),
					`  (${plural(statements.length, "statement")}; a renamed table or column is a drop and a create)`,
				]))
			)
				return false;
			applyStatements(file, statements);
		}
		applyFtsLocal(file, fts);
		return true;
	});
}

/**
 * Writes the next migrations from `src/schema` (or an empty custom one). A schema change that drops
 * a table, a column or a view is reviewed here, when it is authored: `review` sees what it drops and
 * the rollout it needs, and nothing is written when it declines (`null`). A committed migration is
 * never reviewed again.
 */
export async function generateMigrations(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	review: ReviewDrops,
	{ custom = false, name }: { custom?: boolean; name?: string } = {},
): Promise<Array<{ name: string; sql: string }> | null> {
	return withMigrationLock(migrationLockPath(cwd), async () => {
		const dir = migrationsDir(cwd, options);
		const broken = existsSync(dir) ? migrationSetProblems(dir) : [];
		if (broken.length > 0)
			throw new Error(
				[
					`Not generating over an incomplete migration set in ${dir}:`,
					...broken.map((p) => `  - ${p}`),
				].join("\n"),
			);
		const prev = newestSnapshot(dir);
		const adds: NewMigration[] = [];
		if (custom) {
			adds.push({
				name: name ?? "custom",
				sql: CUSTOM_SQL,
				snapshot: { ...prev, id: randomUUID() },
			});
		} else {
			const { snapshot: cur, fts } = readSchemaSnapshot(cwd, env);
			refuseNamespaceCollisions(cur, fts);
			const migrated = migratedFts(dir);
			const sql = await changeSql(
				prev,
				cur,
				fts.filter((def) => migrated.get(def.name) === def.hash),
			);
			const drops = dropLines(schemaDrops(prev, cur));
			if (
				sql !== null &&
				drops.length > 0 &&
				!(await review([
					`Generate a migration in ${options.migrations} that:`,
					...drops.map((d) => `  - ${d}`),
					"",
					"Old code still reads the dropped shape while a rolling deploy runs and after a rollback.",
					"Generate it only as the contract step, once no running or rollback code reads it.",
				]))
			)
				return null;
			if (sql !== null) adds.push({ name: "schema", sql, snapshot: cur });
			for (const pending of pendingFtsMigrations(fts, migrated))
				adds.push({
					name: pending.name,
					sql: `${pending.sql.trimEnd()}\n`,
					snapshot: { ...cur, id: randomUUID() },
				});
		}
		if (adds.length === 0) return [];
		return appendMigrations(dir, adds).map((entry, at) => ({
			name: entry,
			sql: adds[at]?.sql ?? "",
		}));
	});
}

/** Whether `src/schema` differs from the newest migration's schema, or a full-text index from what the migrations create. */
export async function schemaDrifted(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
): Promise<boolean> {
	const dir = migrationsDir(cwd, options);
	const { snapshot: cur, fts } = readSchemaSnapshot(cwd, env);
	return (
		(await stagedChange(newestSnapshot(dir), cur)).statements.length > 0 ||
		pendingFtsMigrations(fts, migratedFts(dir)).length > 0
	);
}

/** Applies the committed migrations to the deployed D1 that the binding names in a wrangler `environment` (`null`: the top-level one). An inherited `CLOUDFLARE_ENV` never picks it. */
export async function applyMigrationsRemote(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	environment: string | null,
): Promise<void> {
	if (options.dialect === "sqlite") {
		throw new Error("Remote migrations not supported for sqlite dialect");
	}
	return withMigrationLock(migrationLockPath(cwd), async () => {
		migrationsApply(cwd, options.binding, { kind: "remote", environment }, env);
	});
}

export async function applyMigrationsLocal(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): Promise<MigrationRun | null> {
	if (options.dialect === "sqlite") {
		assertSqliteDriver();
		const { applySqliteMigrations } = await import("../sqlite/migrate.ts");
		return applySqliteMigrations(
			sqliteFile(cwd, options, env, scratch),
			migrationsDir(cwd, options),
		);
	}
	return withMigrationLock(migrationLockPath(cwd), async () => {
		migrationsApply(
			cwd,
			options.binding,
			{ kind: "local", persist: scratch },
			env,
		);
		return null;
	});
}
