import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { type FtsDefinition, ftsResyncStatements } from "../fts.ts";
import {
	HISTORY_TABLE,
	migrationSetProblems,
	splitStatements,
} from "../sqlite/history.ts";
import type { MigrationRun } from "../sqlite/migrate.ts";
import { BUSY_TIMEOUT } from "../sqlite/pragmas.ts";
import type { DbSettings } from "../types.ts";
import { applyRemote } from "./d1-history.ts";
import { assertSqliteDriver, introspectSqlite } from "./drizzle-kit.ts";
import {
	applyFtsLocal,
	ftsKeepOut,
	ftsState,
	holdsRegistry,
	MASTER_SQL,
	type MasterRow,
	migratedFts,
	pendingFtsMigrations,
	REGISTERED_SQL,
	refuseCollisions,
} from "./fts.ts";
import {
	appendMigrations,
	migrationSql,
	migrationsDir,
	type NewMigration,
	newestSnapshot,
} from "./layout.ts";
import {
	applyFtsD1,
	d1All,
	d1Master,
	d1Transaction,
	ftsKeepOutD1,
	LOCAL_D1,
	type LocalD1,
	schemaOnlyCopy,
	withLocalD1,
} from "./local-d1.ts";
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
import { MIGRATIONS_TABLE, migrationsApply } from "./wrangler.ts";

const CUSTOM_SQL = "-- Custom migration: write its SQL below.\n";

export function sqliteFile(
	cwd: string,
	options: DbSettings,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): string {
	return resolve(cwd, scratch || env[options.fileVar] || options.path);
}

export function localTarget(
	cwd: string,
	options: DbSettings,
	env: NodeJS.ProcessEnv,
): string {
	return options.dialect === "sqlite"
		? sqliteFile(cwd, options, env)
		: "the local D1";
}

function sqliteLocalUrl(
	cwd: string,
	options: DbSettings,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): string {
	const url = sqliteFile(cwd, options, env, scratch);
	mkdirSync(dirname(url), { recursive: true });
	return url;
}

interface Stored {
	sql: ReadonlyMap<string, string>;
	expressionIndexes: ReadonlyMap<string, string>;
}

async function readStored(
	rows: MasterRow[],
	cur: SqliteSnapshot,
): Promise<Stored> {
	return {
		sql: new Map(
			rows.flatMap((row) =>
				(row.type === "table" || row.type === "index") && row.sql !== null
					? [[row.name, row.sql] as const]
					: [],
			),
		),
		expressionIndexes: await expressionIndexSql(cur),
	};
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

const plural = (n: number, one: string): string =>
	`${n} ${one}${n === 1 ? "" : "s"}`;

type Count = (sql: string) => Promise<number>;

async function countLosses(
	count: Count,
	drops: SchemaDrops,
): Promise<string[]> {
	const losses: string[] = [];
	for (const t of drops.tables)
		losses.push(
			`drops the table "${t}" and its ${plural(await count(`SELECT count(*) AS n FROM ${ident(t)}`), "row")}`,
		);
	for (const { table, column } of drops.columns)
		losses.push(
			`drops the column "${column}" of "${table}" and its ${plural(await count(`SELECT count(*) AS n FROM ${ident(table)} WHERE ${ident(column)} IS NOT NULL`), "value")}`,
		);
	for (const v of drops.views) losses.push(`drops the view "${v}"`);
	return losses;
}

const REMOVES_ON_DELETE = new Set(["CASCADE", "SET NULL", "SET DEFAULT"]);

interface DeleteAction {
	table: string;
	columns: string[];
	parent: string;
	action: string;
}

function deleteActions(
	held: SqliteSnapshot,
	rebuilt: ReadonlySet<string>,
	drops: SchemaDrops,
): DeleteAction[] {
	const dropped = new Set(drops.tables);
	const removed = new Set([...rebuilt, ...drops.tables]);
	return Object.entries(held.tables).flatMap(([table, def]) =>
		dropped.has(table)
			? []
			: Object.values(def.foreignKeys).flatMap((fk) => {
					const action = (fk.onDelete ?? "no action").toUpperCase();
					return removed.has(fk.tableTo) && REMOVES_ON_DELETE.has(action)
						? [{ table, columns: fk.columnsFrom, parent: fk.tableTo, action }]
						: [];
				}),
	);
}

const describeAction = (a: DeleteAction): string =>
	`"${a.table}" references "${a.parent}" ON DELETE ${a.action}, and the change replaces or drops "${a.parent}"`;

const D1_ACTIONS =
	"D1 keeps foreign keys enforced while it replaces a table, so dropping the old table runs these actions on the referencing rows.";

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
	options: DbSettings,
	env: NodeJS.ProcessEnv,
	review: ReviewDrops,
): Promise<boolean> {
	assertSqliteDriver();
	return withMigrationLock(migrationLockPath(cwd), async () => {
		const { snapshot: cur, fts } = readSchemaSnapshot(cwd, env);
		refuseNamespaceCollisions(cur, fts);
		if (options.dialect === "d1")
			return withLocalD1(cwd, options.persist, options.binding, (db) =>
				pushLocalD1(cwd, env, db, cur, fts, review),
			);
		return pushSqlite(
			cwd,
			env,
			sqliteLocalUrl(cwd, options, env),
			cur,
			fts,
			review,
		);
	});
}

interface PushPlan {
	held: SqliteSnapshot;
	statements: string[];
	rebuilt: ReadonlySet<string>;
	drops: SchemaDrops;
}

async function planPush(
	cwd: string,
	env: NodeJS.ProcessEnv,
	file: string,
	rows: MasterRow[],
	keepOut: string[],
	cur: SqliteSnapshot,
): Promise<PushPlan | null> {
	const held = forDiff(
		introspectSqlite(
			cwd,
			file,
			[MIGRATIONS_TABLE, HISTORY_TABLE, ...keepOut],
			env,
		),
		cur,
		await readStored(rows, cur),
	);
	const { statements, rebuilt } = await stagedChange(held, cur);
	if (statements.length === 0) return null;
	return {
		statements: splitStatements(migrationSql(statements)),
		rebuilt,
		drops: schemaDrops(held, cur),
		held,
	};
}

function refuseResultCollisions(
	cwd: string,
	target: string,
	rows: MasterRow[],
	registered: { name: string; hash: string }[],
	keepOut: string[],
	plan: PushPlan,
	fts: FtsDefinition[],
): void {
	const copy = schemaOnlyCopy(cwd, rows, keepOut);
	try {
		const db = openSqlite(copy.file);
		let planned: MasterRow[];
		try {
			db.pragma("foreign_keys = OFF");
			for (const statement of plan.statements) db.exec(statement);
			planned = db.prepare<[], MasterRow>(MASTER_SQL).all();
		} finally {
			db.close();
		}
		const skip = new Set(keepOut);
		const tables = new Set([
			...planned.filter((r) => r.type === "table").map((r) => r.name),
			...rows.filter((r) => skip.has(r.name)).map((r) => r.name),
		]);
		const result = [
			...planned,
			...rows.filter(
				(r) =>
					skip.has(r.name) || (r.type === "trigger" && tables.has(r.tbl_name)),
			),
		];
		refuseCollisions(target, ftsState(result, registered, fts).collisions);
	} finally {
		copy.drop();
	}
}

async function approvePush(
	target: string,
	count: Count,
	plan: PushPlan,
	review: ReviewDrops,
): Promise<boolean> {
	const losses = await countLosses(count, plan.drops);
	return (
		losses.length === 0 ||
		review([
			`Push src/schema to ${target}:`,
			...losses.map((l) => `  - ${l}`),
			`  (${plural(plan.statements.length, "statement")}; a renamed table or column is a drop and a create)`,
		])
	);
}

async function pushSqlite(
	cwd: string,
	env: NodeJS.ProcessEnv,
	file: string,
	cur: SqliteSnapshot,
	fts: FtsDefinition[],
	review: ReviewDrops,
): Promise<boolean> {
	const keepOut = ftsKeepOut(file, fts);
	const db = openSqlite(file);
	let approved: boolean;
	let plan: PushPlan | null;
	try {
		const rows = db.prepare<[], MasterRow>(MASTER_SQL).all();
		plan = await planPush(cwd, env, file, rows, keepOut, cur);
		if (plan)
			refuseResultCollisions(
				cwd,
				file,
				rows,
				holdsRegistry(rows)
					? db.prepare<[], { name: string; hash: string }>(REGISTERED_SQL).all()
					: [],
				keepOut,
				plan,
				fts,
			);
		const count: Count = async (sql) =>
			db.prepare<[], { n: number }>(sql).get()?.n ?? 0;
		approved = plan === null || (await approvePush(file, count, plan, review));
	} finally {
		db.close();
	}
	if (!approved) return false;
	if (plan) applyStatements(file, plan.statements);
	applyFtsLocal(file, fts);
	return true;
}

async function pushLocalD1(
	cwd: string,
	env: NodeJS.ProcessEnv,
	db: LocalD1,
	cur: SqliteSnapshot,
	fts: FtsDefinition[],
	review: ReviewDrops,
): Promise<boolean> {
	const keepOut = await ftsKeepOutD1(db, fts);
	const rows = await d1Master(db);
	const copy = schemaOnlyCopy(cwd, rows, keepOut);
	let plan: PushPlan | null;
	try {
		plan = await planPush(cwd, env, copy.file, rows, keepOut, cur);
	} finally {
		copy.drop();
	}
	if (plan) {
		refuseResultCollisions(
			cwd,
			LOCAL_D1,
			rows,
			holdsRegistry(rows)
				? await d1All<{ name: string; hash: string }>(db, REGISTERED_SQL)
				: [],
			keepOut,
			plan,
			fts,
		);
		const count: Count = async (sql) =>
			(await d1All<{ n: number }>(db, sql))[0]?.n ?? 0;
		const removed: string[] = [];
		for (const a of deleteActions(plan.held, plan.rebuilt, plan.drops)) {
			const n = await count(
				`SELECT count(*) AS n FROM ${ident(a.table)} WHERE ${a.columns.map((c) => `${ident(c)} IS NOT NULL`).join(" AND ")}`,
			);
			if (n > 0) removed.push(`${plural(n, "row")}: ${describeAction(a)}`);
		}
		if (removed.length > 0)
			throw new Error(
				[
					`Pushing src/schema to ${LOCAL_D1} would delete or change rows no part of the change names; nothing was changed:`,
					...removed.map((r) => `  - ${r}`),
					D1_ACTIONS,
					"Empty those tables first, or run `slotform db reset` and let `slotform dev` seed again.",
				].join("\n"),
			);
		if (!(await approvePush(LOCAL_D1, count, plan, review))) return false;
		await d1Transaction(db, plan.statements);
	}
	await applyFtsD1(db, fts);
	return true;
}

export async function generateMigrations(
	cwd: string,
	options: DbSettings,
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
			const change = await changeSql(
				prev,
				cur,
				fts.filter((def) => migrated.get(def.name) === def.hash),
			);
			if (change !== null) {
				const drops = schemaDrops(prev, cur);
				const dropped = dropLines(drops);
				const actions =
					options.dialect === "d1"
						? deleteActions(prev, change.rebuilt, drops).map(describeAction)
						: [];
				if (
					(dropped.length > 0 || actions.length > 0) &&
					!(await review([
						`Generate a migration in ${options.migrations} that:`,
						...dropped.map((d) => `  - ${d}`),
						...(dropped.length > 0
							? [
									"Old code still reads the dropped shape while a rolling deploy runs and after a rollback.",
									"Generate it only as the contract step, once no running or rollback code reads it.",
								]
							: []),
						...actions.map((a) => `  - ${a}`),
						...(actions.length > 0
							? [
									D1_ACTIONS,
									"Generate it only for tables that hold no rows yet, or add a custom migration before it that copies them out and one after it that restores them.",
								]
							: []),
					]))
				)
					return null;
				adds.push({ name: "schema", sql: change.sql, snapshot: cur });
			}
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
	options: DbSettings,
	env: NodeJS.ProcessEnv,
): Promise<boolean> {
	const dir = migrationsDir(cwd, options);
	const { snapshot: cur, fts } = readSchemaSnapshot(cwd, env);
	return (
		(await stagedChange(newestSnapshot(dir), cur)).statements.length > 0 ||
		pendingFtsMigrations(fts, migratedFts(dir)).length > 0
	);
}

/** Applies the committed migrations to the deployed D1 that the binding names in a wrangler `environment` (`null`: the top-level one), under a lock held in that database, checking its history before and after. An inherited `CLOUDFLARE_ENV` never picks it. */
export async function applyMigrationsRemote(
	cwd: string,
	options: DbSettings,
	env: NodeJS.ProcessEnv,
	environment: string | null,
): Promise<{ before: string[]; ran: string[] }> {
	if (options.dialect === "sqlite") {
		throw new Error("Remote migrations not supported for sqlite dialect");
	}
	return applyRemote(
		cwd,
		options,
		migrationsDir(cwd, options),
		environment,
		env,
	);
}

export async function applyMigrationsLocal(
	cwd: string,
	options: DbSettings,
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
			{ kind: "local", persist: scratch ?? options.persist },
			env,
		);
		return null;
	});
}
