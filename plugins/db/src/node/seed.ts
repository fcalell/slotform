import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type Database from "better-sqlite3";
import { getTableColumns, getTableName } from "drizzle-orm";
import { getTableConfig, type SQLiteTable } from "drizzle-orm/sqlite-core";
import type { SeedEntry } from "../orm.ts";
import { BUSY_TIMEOUT, FOREIGN_KEYS } from "../sqlite/pragmas.ts";
import type { DbSettings } from "../types.ts";
import { d1All, d1Transaction, type LocalD1, withLocalD1 } from "./local-d1.ts";
import { sqliteFile } from "./push.ts";
import { openSqlite } from "./sqlite.ts";
import { executeSqlFile, queryD1 } from "./wrangler.ts";

const MAX_PARAMS_PER_STATEMENT = 100;

type SqlPrimitive = string | number | bigint | boolean | null | Uint8Array;

export interface TableSeedSpec {
	table: string;
	pkColumns: string[];
	rows: Array<Record<string, SqlPrimitive>>;
}

function ident(name: string): string {
	return `"${name.replace(/"/g, '""')}"`;
}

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

function chunk<T>(items: T[], size: number): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < items.length; i += size)
		out.push(items.slice(i, i + size));
	return out;
}

function cell(row: Record<string, SqlPrimitive>, column: string): SqlPrimitive {
	const value = row[column];
	return value === undefined ? null : value;
}

function insertStatements(
	table: string,
	rows: Array<Record<string, SqlPrimitive>>,
	pkColumns: string[] | null,
): string[] {
	const groups = new Map<
		string,
		{ columns: string[]; rows: Array<Record<string, SqlPrimitive>> }
	>();
	for (const row of rows) {
		const columns = Object.keys(row).sort();
		const key = columns.join(",");
		const group = groups.get(key);
		if (group) group.rows.push(row);
		else groups.set(key, { columns, rows: [row] });
	}

	const statements: string[] = [];
	for (const { columns, rows: groupRows } of groups.values()) {
		const rowsPerStatement = Math.max(
			1,
			Math.floor(MAX_PARAMS_PER_STATEMENT / columns.length),
		);
		const columnList = columns.map(ident).join(", ");

		let conflict = "";
		if (pkColumns) {
			const updatable = columns.filter((c) => !pkColumns.includes(c));
			const target = pkColumns.map(ident).join(", ");
			conflict = updatable.length
				? ` ON CONFLICT(${target}) DO UPDATE SET ${updatable
						.map((c) => `${ident(c)} = excluded.${ident(c)}`)
						.join(", ")}`
				: ` ON CONFLICT(${target}) DO NOTHING`;
		}

		for (const batch of chunk(groupRows, rowsPerStatement)) {
			const values = batch
				.map(
					(row) => `(${columns.map((c) => literal(cell(row, c))).join(", ")})`,
				)
				.join(", ");
			statements.push(
				`INSERT INTO ${ident(table)} (${columnList}) VALUES ${values}${conflict};`,
			);
		}
	}
	return statements;
}

function pruneWhere(spec: TableSeedSpec): string | null {
	const { pkColumns, rows } = spec;
	if (rows.length === 0 || pkColumns.length === 0) return null;
	const [single] = pkColumns;
	if (pkColumns.length === 1 && single !== undefined) {
		const keep = rows.map((r) => literal(cell(r, single))).join(", ");
		return `${ident(single)} NOT IN (${keep})`;
	}
	const target = pkColumns.map(ident).join(", ");
	const keep = rows
		.map((r) => `(${pkColumns.map((c) => literal(cell(r, c))).join(", ")})`)
		.join(", ");
	return `(${target}) NOT IN (VALUES ${keep})`;
}

function seedStatements(
	specs: TableSeedSpec[],
	{ prune }: { prune: boolean },
): string[] {
	const statements: string[] = [];
	for (const spec of specs) {
		if (spec.rows.length === 0) continue;
		const keys = spec.pkColumns.length > 0 ? spec.pkColumns : null;
		statements.push(...insertStatements(spec.table, spec.rows, keys));
		const where = prune ? pruneWhere(spec) : null;
		if (where !== null)
			statements.push(`DELETE FROM ${ident(spec.table)} WHERE ${where};`);
	}
	return statements;
}

function tableToSpec(
	table: SQLiteTable,
	rows: Array<Record<string, unknown>>,
): TableSeedSpec {
	const columns = getTableColumns(table);
	const config = getTableConfig(table);
	const tableName = getTableName(table);

	const byJsKey = new Map<string, (typeof columns)[string]>(
		Object.entries(columns),
	);

	const pkNames = new Set<string>();
	for (const column of Object.values(columns)) {
		if (column.primary) pkNames.add(column.name);
	}
	for (const pk of config.primaryKeys) {
		for (const column of pk.columns) pkNames.add(column.name);
	}

	const specRows = rows.map((row, i) => {
		const out: Record<string, SqlPrimitive> = {};
		for (const [jsKey, value] of Object.entries(row)) {
			const column = byJsKey.get(jsKey);
			if (!column) {
				throw new Error(
					`Seed for table "${tableName}": unknown column "${jsKey}"`,
				);
			}
			if (value === undefined) continue;
			out[column.name] =
				value === null
					? null
					: (column.mapToDriverValue(value) as SqlPrimitive);
		}
		for (const pk of pkNames) {
			if (!(pk in out)) {
				throw new Error(
					`Seed row ${i} for table "${tableName}" is missing primary key column "${pk}" — ` +
						"seed rows must carry their primary key so they can be upserted idempotently.",
				);
			}
		}
		return out;
	});

	return { table: tableName, pkColumns: [...pkNames], rows: specRows };
}

interface LoadedSeed {
	specs: TableSeedSpec[];
	prune: boolean;
}

export async function loadSeed(cwd: string): Promise<LoadedSeed | null> {
	const seedPath = join(cwd, "src", "schema", "seed.ts");
	if (!existsSync(seedPath)) return null;
	const mod = (await import(
		`${pathToFileURL(seedPath).href}?t=${Date.now()}`
	)) as {
		default?: unknown;
		prune?: unknown;
	};
	const entries = mod.default;
	if (!Array.isArray(entries)) {
		throw new Error(
			"src/schema/seed.ts must `export default defineSeed([...])`",
		);
	}
	if (mod.prune !== undefined && typeof mod.prune !== "boolean") {
		throw new Error(
			"src/schema/seed.ts: `export const prune` must be a boolean",
		);
	}
	return {
		specs: (entries as SeedEntry[]).map((e) => tableToSpec(e.table, e.rows)),
		prune: mod.prune === true,
	};
}

export type SeedStore =
	| { kind: "scratch"; scratch: string }
	| { kind: "local" }
	| { kind: "remote"; environment: string | null };

/** What deleting a pruned table's rows does to another table through a foreign key. */
export interface SeedEffect {
	table: string;
	rows: number;
	action: "deleted" | "set to null" | "reset to its default" | "blocks";
}

export interface SeedTablePlan {
	table: string;
	rows: number;
	deletes: number;
	effects: SeedEffect[];
}

export interface SeedPlan {
	tables: SeedTablePlan[];
	prune: boolean;
	statements: string[];
	specs: TableSeedSpec[];
}

function assertDistinct(specs: TableSeedSpec[]): void {
	const tables = new Set<string>();
	for (const spec of specs) {
		if (tables.has(spec.table))
			throw new Error(
				`src/schema/seed.ts seeds the table "${spec.table}" twice; give each table one seedTable()`,
			);
		tables.add(spec.table);
		if (spec.pkColumns.length === 0) continue;
		const keys = new Set<string>();
		for (const row of spec.rows) {
			const key = JSON.stringify(
				spec.pkColumns.map((c) => String(cell(row, c))),
			);
			if (keys.has(key))
				throw new Error(
					`src/schema/seed.ts has two rows of "${spec.table}" with the key ${key}`,
				);
			keys.add(key);
		}
	}
}

type Query = (sql: string) => Promise<Array<Record<string, unknown>>>;

interface ForeignKey {
	child: string;
	from: string[];
	parent: string;
	to: string[];
	onDelete: string;
}

const FOREIGN_KEYS_SQL = `SELECT m.name AS child, f.id AS id, f.seq AS seq, f."table" AS parent, f."from" AS "from", f."to" AS "to", f.on_delete AS on_delete FROM sqlite_master AS m JOIN pragma_foreign_key_list(m.name) AS f WHERE m.type = 'table' ORDER BY m.name, f.id, f.seq`;

async function readForeignKeys(query: Query): Promise<ForeignKey[]> {
	const keys = new Map<string, ForeignKey>();
	const primaryKey = async (table: string): Promise<string[]> =>
		(
			await query(
				`SELECT name FROM pragma_table_info(${literal(table)}) WHERE pk > 0 ORDER BY pk`,
			)
		).map((r) => String(r.name));
	for (const row of await query(FOREIGN_KEYS_SQL)) {
		const child = String(row.child);
		const id = `${child}\u0000${String(row.id)}`;
		const key = keys.get(id) ?? {
			child,
			from: [],
			parent: String(row.parent),
			to: [],
			onDelete: String(row.on_delete).toUpperCase(),
		};
		key.from.push(String(row.from));
		if (row.to !== null) key.to.push(String(row.to));
		keys.set(id, key);
	}
	for (const key of keys.values())
		if (key.to.length === 0) key.to = await primaryKey(key.parent);
	return [...keys.values()];
}

const columnList = (columns: string[]): string =>
	columns.length === 1
		? ident(columns[0] ?? "")
		: `(${columns.map(ident).join(", ")})`;

const ACTIONS: Record<string, SeedEffect["action"]> = {
	CASCADE: "deleted",
	"SET NULL": "set to null",
	"SET DEFAULT": "reset to its default",
	RESTRICT: "blocks",
	"NO ACTION": "blocks",
};

async function effectsOf(
	query: Query,
	keys: ForeignKey[],
	table: string,
	where: string,
	path: string[],
): Promise<SeedEffect[]> {
	const effects: SeedEffect[] = [];
	for (const key of keys) {
		if (key.parent !== table || path.includes(key.child)) continue;
		const action = ACTIONS[key.onDelete] ?? "blocks";
		const childWhere = `${columnList(key.from)} IN (SELECT ${key.to.map(ident).join(", ")} FROM ${ident(table)} WHERE ${where})`;
		const rows = Number(
			(
				await query(
					`SELECT count(*) AS n FROM ${ident(key.child)} WHERE ${childWhere}`,
				)
			)[0]?.n ?? 0,
		);
		if (rows === 0) continue;
		effects.push({ table: key.child, rows, action });
		if (action === "deleted")
			effects.push(
				...(await effectsOf(query, keys, key.child, childWhere, [
					...path,
					key.child,
				])),
			);
	}
	return effects;
}

type PruneEffects = Array<Pick<SeedTablePlan, "deletes" | "effects">>;

async function pruneEffects(
	query: Query,
	specs: TableSeedSpec[],
): Promise<PruneEffects> {
	let keys: ForeignKey[] | null = null;
	const effects: PruneEffects = [];
	for (const spec of specs) {
		const where = pruneWhere(spec);
		const deletes =
			where === null
				? 0
				: Number(
						(
							await query(
								`SELECT count(*) AS n FROM ${ident(spec.table)} WHERE ${where}`,
							)
						)[0]?.n ?? 0,
					);
		if (where === null || deletes === 0) {
			effects.push({ deletes, effects: [] });
			continue;
		}
		keys ??= await readForeignKeys(query);
		effects.push({
			deletes,
			effects: await effectsOf(query, keys, spec.table, where, [spec.table]),
		});
	}
	return effects;
}

function sqliteQuery(db: Database.Database): Query {
	return async (sql) => db.prepare<[], Record<string, unknown>>(sql).all();
}

const d1Query =
	(db: LocalD1): Query =>
	(sql) =>
		d1All<Record<string, unknown>>(db, sql);

function localPersist(
	store: SeedStore,
	options: DbSettings & { dialect: "d1" },
): string {
	return store.kind === "scratch" ? store.scratch : options.persist;
}

const unchanged = (now: PruneEffects, plan: SeedPlan): boolean =>
	JSON.stringify(now) ===
	JSON.stringify(
		plan.tables.map(({ deletes, effects }) => ({ deletes, effects })),
	);

const CHANGED =
	"The database changed since this seed was reviewed: nothing was seeded. Review it again.";

async function readStore(
	cwd: string,
	options: DbSettings,
	env: NodeJS.ProcessEnv,
	store: SeedStore,
	specs: TableSeedSpec[],
): Promise<PruneEffects> {
	if (specs.every((spec) => pruneWhere(spec) === null))
		return specs.map(() => ({ deletes: 0, effects: [] }));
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
			return await pruneEffects(sqliteQuery(db), specs);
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
		);
	return withLocalD1(cwd, localPersist(store, options), options.binding, (db) =>
		pruneEffects(d1Query(db), specs),
	);
}

/** The seed's effect on one store, read once: what each table receives and, when `prune` is asked, how many rows it would delete there and what those deletions do through foreign keys. Null without `src/schema/seed.ts`. */
export async function planSeed(
	cwd: string,
	options: DbSettings,
	env: NodeJS.ProcessEnv,
	store: SeedStore,
	{ prune }: { prune: boolean },
): Promise<SeedPlan | null> {
	if (options.dialect === "sqlite" && store.kind === "remote")
		throw new Error(
			"`--remote` seeding is not supported for the sqlite dialect",
		);
	const seed = await loadSeed(cwd);
	if (seed === null) return null;
	assertDistinct(seed.specs);
	const fresh = store.kind === "scratch";
	const keyless = seed.specs.filter(
		(s) => s.pkColumns.length === 0 && s.rows.length > 0,
	);
	if (!fresh && keyless.length > 0)
		throw new Error(
			`Seeding ${keyless.map((s) => `"${s.table}"`).join(", ")} needs a primary key: without one a seed can only insert duplicates into a database that already holds rows`,
		);
	const pruning = prune && seed.prune;
	const read = pruning
		? await readStore(cwd, options, env, store, seed.specs)
		: seed.specs.map(() => ({ deletes: 0, effects: [] }));
	return {
		tables: seed.specs.map((spec, at) => ({
			table: spec.table,
			rows: spec.rows.length,
			deletes: read[at]?.deletes ?? 0,
			effects: read[at]?.effects ?? [],
		})),
		prune: pruning,
		statements: seedStatements(seed.specs, { prune: pruning }),
		specs: seed.specs,
	};
}

const plural = (n: number, one: string): string =>
	`${n} ${one}${n === 1 ? "" : "s"}`;

function describeEffect({ table, rows, action }: SeedEffect): string {
	return action === "blocks"
		? `${plural(rows, "row")} of "${table}" still point at them, so the seed fails`
		: `${plural(rows, "row")} of "${table}" ${action}`;
}

export function describeSeedPlan(
	plan: SeedPlan,
): Array<{ label: string; detail: string }> {
	return plan.tables.map(({ table, rows, deletes, effects }) => {
		const count = `${plural(rows, "row")} upserted`;
		return {
			label: table,
			detail:
				rows === 0
					? "nothing seeded; existing rows kept"
					: deletes > 0
						? [
								`${count}; ${plural(deletes, "other row")} DELETED`,
								...effects.map(describeEffect),
							].join("; ")
						: `${count}; other rows kept`,
		};
	});
}

/** The rows the plan removes or changes outside what it upserts: pruned rows and what their foreign keys take with them. */
export function seedDeletes(plan: SeedPlan): number {
	return plan.tables.reduce(
		(sum, t) =>
			sum + t.deletes + t.effects.reduce((more, e) => more + e.rows, 0),
		0,
	);
}

export async function executeSeed(
	cwd: string,
	options: DbSettings,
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
				if (
					plan.prune &&
					!unchanged(await pruneEffects(sqliteQuery(db), plan.specs), plan)
				)
					throw new Error(CHANGED);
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
			if (
				plan.prune &&
				!unchanged(await pruneEffects(d1Query(db), plan.specs), plan)
			)
				throw new Error(CHANGED);
			await d1Transaction(db, plan.statements);
		},
	);
}
