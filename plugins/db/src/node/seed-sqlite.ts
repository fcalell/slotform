import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type Database from "better-sqlite3";
import { getTableName } from "drizzle-orm";
import { getTableConfig, type SQLiteTable } from "drizzle-orm/sqlite-core";
import { BUSY_TIMEOUT, FOREIGN_KEYS } from "../sqlite/pragmas.ts";
import type { D1Settings, SqliteFamily } from "../types.ts";
import { d1All, d1Transaction, type LocalD1, withLocalD1 } from "./local-d1.ts";
import { sqliteFile } from "./push.ts";
import {
	type ForeignKey,
	ident,
	type PruneEffects,
	pruneEffects,
	type Query,
	requireUnchanged,
	type SeedDialect,
	type SeedPlan,
	type SqlPrimitive,
	seedPlan,
	type TableSeedSpec,
} from "./seed.ts";
import { openSqlite } from "./sqlite.ts";
import { executeSqlFile, queryD1 } from "./wrangler.ts";

function literal(value: SqlPrimitive): string {
	if (value === null) return "NULL";
	if (typeof value === "boolean") return value ? "1" : "0";
	if (typeof value === "number") {
		if (!Number.isFinite(value)) {
			throw new Error(`Cannot serialize non-finite number in seed: ${value}`);
		}
		return String(value);
	}
	if (typeof value === "bigint") return value.toString();
	if (value instanceof Uint8Array) {
		let hex = "";
		for (const byte of value) hex += byte.toString(16).padStart(2, "0");
		return `X'${hex}'`;
	}
	return `'${value.replace(/'/g, "''")}'`;
}

const FOREIGN_KEYS_SQL = `SELECT m.name AS child, f.id AS id, f.seq AS seq, f."table" AS parent, f."from" AS "from", f."to" AS "to", f.on_delete AS on_delete FROM sqlite_master AS m JOIN pragma_foreign_key_list(m.name) AS f WHERE m.type = 'table' ORDER BY m.name, f.id, f.seq`;

async function readForeignKeys(query: Query): Promise<ForeignKey[]> {
	const keys = new Map<string, ForeignKey & { name: string }>();
	const primaryKey = async (name: string): Promise<string[]> =>
		(
			await query(
				`SELECT name FROM pragma_table_info(${literal(name)}) WHERE pk > 0 ORDER BY pk`,
			)
		).map((r) => String(r.name));
	for (const row of await query(FOREIGN_KEYS_SQL)) {
		const child = ident(String(row.child));
		const id = `${child}\u0000${String(row.id)}`;
		const key = keys.get(id) ?? {
			child,
			from: [],
			parent: ident(String(row.parent)),
			name: String(row.parent),
			to: [],
			onDelete: String(row.on_delete).toUpperCase(),
		};
		key.from.push(String(row.from));
		if (row.to !== null) key.to.push(String(row.to));
		keys.set(id, key);
	}
	for (const key of keys.values())
		if (key.to.length === 0) key.to = await primaryKey(key.name);
	return [...keys.values()].map(({ name: _, ...key }) => key);
}

const SQLITE_SEED: SeedDialect = {
	literal,
	identify(table) {
		const config = getTableConfig(table as SQLiteTable);
		return {
			ref: ident(getTableName(table)),
			keys: [
				...new Set([
					...config.columns.filter((column) => column.primary),
					...config.primaryKeys.flatMap((pk) => pk.columns),
				]),
			],
		};
	},
	keyRows: (rows) => `VALUES ${rows.join(", ")}`,
	inserting: "",
	afterInsert: () => [],
	readForeignKeys,
};

export type SeedStore =
	| { kind: "scratch"; scratch: string }
	| { kind: "local" }
	| { kind: "remote"; environment: string | null };

function sqliteQuery(db: Database.Database): Query {
	return async (sql) => db.prepare<[], Record<string, unknown>>(sql).all();
}

const d1Query =
	(db: LocalD1): Query =>
	(sql) =>
		d1All<Record<string, unknown>>(db, sql);

function localPersist(store: SeedStore, options: D1Settings): string {
	return store.kind === "scratch" ? store.scratch : options.persist;
}

async function readStore(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
	store: SeedStore,
	specs: TableSeedSpec[],
): Promise<PruneEffects> {
	if (options.dialect === "sqlite") {
		const file = sqliteFile(
			cwd,
			options,
			env,
			store.kind === "scratch" ? store.scratch : undefined,
		);
		if (!existsSync(file))
			return specs.map(() => ({ deletes: 0, effects: [] }));
		const db = openSqlite(file, { readonly: true });
		try {
			return await pruneEffects(sqliteQuery(db), specs, SQLITE_SEED);
		} finally {
			db.close();
		}
	}
	if (store.kind === "remote")
		return pruneEffects(
			async (sql) =>
				queryD1(
					cwd,
					options.binding,
					{ kind: "remote", environment: store.environment },
					sql,
					env,
				),
			specs,
			SQLITE_SEED,
		);
	return withLocalD1(cwd, localPersist(store, options), options.binding, (db) =>
		pruneEffects(d1Query(db), specs, SQLITE_SEED),
	);
}

export async function planSeed(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
	store: SeedStore,
	{ prune }: { prune: boolean },
): Promise<SeedPlan | null> {
	return seedPlan(
		cwd,
		SQLITE_SEED,
		{ prune, fresh: store.kind === "scratch" },
		(specs) => readStore(cwd, options, env, store, specs),
	);
}

export async function executeSeed(
	cwd: string,
	options: SqliteFamily,
	env: NodeJS.ProcessEnv,
	store: SeedStore,
	plan: SeedPlan,
): Promise<void> {
	if (plan.statements.length === 0) return;
	if (options.dialect === "sqlite") {
		const db = openSqlite(
			sqliteFile(
				cwd,
				options,
				env,
				store.kind === "scratch" ? store.scratch : undefined,
			),
		);
		try {
			db.pragma(BUSY_TIMEOUT);
			db.pragma(FOREIGN_KEYS);
			db.exec("BEGIN IMMEDIATE");
			try {
				await requireUnchanged(sqliteQuery(db), plan, SQLITE_SEED);
				db.exec(plan.statements.join("\n"));
				db.exec("COMMIT");
			} catch (error) {
				db.exec("ROLLBACK");
				throw error;
			}
		} finally {
			db.close();
		}
		return;
	}
	if (store.kind === "remote") {
		const dir = mkdtempSync(join(tmpdir(), "slotform-seed-"));
		try {
			const file = join(dir, "seed.sql");
			writeFileSync(file, `${plan.statements.join("\n")}\n`, {
				encoding: "utf-8",
				mode: 0o600,
			});
			executeSqlFile(
				cwd,
				options.binding,
				{ kind: "remote", environment: store.environment },
				file,
				env,
			);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
		return;
	}
	await withLocalD1(
		cwd,
		localPersist(store, options),
		options.binding,
		async (db) => {
			await requireUnchanged(d1Query(db), plan, SQLITE_SEED);
			await d1Transaction(db, plan.statements);
		},
	);
}
