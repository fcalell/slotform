import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { getTableColumns, getTableName } from "drizzle-orm";
import { getTableConfig, type SQLiteTable } from "drizzle-orm/sqlite-core";
import type { SeedEntry } from "../orm.ts";
import { BUSY_TIMEOUT, FOREIGN_KEYS } from "../sqlite/pragmas.ts";
import type { ResolvedDbOptions } from "../types.ts";
import { DB_KIT_DIR } from "./layout.ts";
import { sqliteFile } from "./push.ts";
import { executeSqlFile } from "./wrangler.ts";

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

function pruneStatement(
	table: string,
	pkColumns: string[],
	rows: Array<Record<string, SqlPrimitive>>,
): string {
	const [single] = pkColumns;
	if (pkColumns.length === 1 && single !== undefined) {
		const keep = rows.map((r) => literal(cell(r, single))).join(", ");
		return `DELETE FROM ${ident(table)} WHERE ${ident(single)} NOT IN (${keep});`;
	}
	const target = pkColumns.map(ident).join(", ");
	const keep = rows
		.map((r) => `(${pkColumns.map((c) => literal(cell(r, c))).join(", ")})`)
		.join(", ");
	return `DELETE FROM ${ident(table)} WHERE (${target}) NOT IN (${keep});`;
}

export function buildSeedSql(
	specs: TableSeedSpec[],
	{ prune = true }: { prune?: boolean } = {},
): string {
	const statements: string[] = [];
	for (const spec of specs) {
		const { table, pkColumns, rows } = spec;
		if (rows.length === 0) {
			if (prune) statements.push(`DELETE FROM ${ident(table)};`);
			continue;
		}
		if (pkColumns.length === 0) {
			if (!prune) continue;
			statements.push(`DELETE FROM ${ident(table)};`);
			statements.push(...insertStatements(table, rows, null));
			continue;
		}
		statements.push(...insertStatements(table, rows, pkColumns));
		if (prune) statements.push(pruneStatement(table, pkColumns, rows));
	}
	return statements.length ? `${statements.join("\n")}\n` : "";
}

export function describeSeed(
	specs: TableSeedSpec[],
	{ prune }: { prune: boolean },
): Array<{ label: string; detail: string }> {
	return specs.map(({ table, pkColumns, rows }) => {
		const count = `${rows.length} row${rows.length === 1 ? "" : "s"}`;
		if (rows.length === 0) {
			return {
				label: table,
				detail: prune ? "all rows deleted" : "left alone",
			};
		}
		if (pkColumns.length === 0) {
			return {
				label: table,
				detail: prune
					? `${count}; table emptied and refilled`
					: "left alone: no primary key",
			};
		}
		return {
			label: table,
			detail: prune
				? `${count} upserted; every other row deleted`
				: `${count} upserted; other rows kept`,
		};
	});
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

async function buildSeedSqlFromCwd(
	cwd: string,
	{ remote = false }: { remote?: boolean } = {},
): Promise<string | null> {
	const seed = await loadSeed(cwd);
	if (seed === null) return null;
	const sql = buildSeedSql(seed.specs, { prune: !remote || seed.prune });
	return sql.length ? sql : null;
}

export async function applySeed(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	opts: { remote: boolean; scratch?: string },
): Promise<boolean> {
	const sql = await buildSeedSqlFromCwd(cwd, { remote: opts.remote });
	if (sql === null) return false;

	if (options.dialect === "sqlite") {
		if (opts.remote) {
			throw new Error(
				"`--remote` seeding is not supported for the sqlite dialect",
			);
		}
		const { default: Database } = await import("better-sqlite3");
		const db = new Database(sqliteFile(cwd, options, env, opts.scratch));
		try {
			db.pragma(BUSY_TIMEOUT);
			db.pragma(FOREIGN_KEYS);
			db.transaction(() => db.exec(sql))();
		} finally {
			db.close();
		}
		return true;
	}

	const databaseName = options.databaseId;
	if (!databaseName) {
		throw new Error("Cannot seed: no databaseId configured");
	}
	const seedFile = join(DB_KIT_DIR, "seed.sql");
	mkdirSync(join(cwd, DB_KIT_DIR), { recursive: true });
	writeFileSync(join(cwd, seedFile), sql, "utf-8");
	executeSqlFile(
		cwd,
		databaseName,
		opts.remote ? "remote" : "local",
		seedFile,
		env,
		opts.scratch,
	);
	return true;
}
