import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { FtsDefinition } from "../../fts.ts";
import { HISTORY_TABLE, splitStatements } from "../../migrations/history.ts";
import { SqliteConnection } from "../../sqlite/connection.ts";
import { DB_KIT_DIR, migrationSql } from "../layout.ts";
import { migrationLockPath, withMigrationLock } from "../lock.ts";
import { readSchemaSnapshot } from "../schema.ts";
import { ident } from "../seed.ts";
import type { ReviewDrops } from "../tooling.ts";
import { introspectSqlite } from "./drizzle-kit.ts";
import {
	ftsState,
	MASTER_SQL,
	type MasterRow,
	refuseCollisions,
} from "./fts.ts";
import { D1_MIGRATIONS_TABLE } from "./objects.ts";
import {
	expressionIndexSql,
	refuseNamespaceCollisions,
	type SchemaDrops,
	type SqliteSnapshot,
	schemaDrops,
	stagedChange,
} from "./snapshot.ts";

const ORDER = ["table", "index", "view"];

export function schemaOnlyCopy(
	cwd: string,
	rows: MasterRow[],
	keepOut: string[],
): { file: string; drop: () => void } {
	const root = join(cwd, DB_KIT_DIR);
	mkdirSync(root, { recursive: true });
	const dir = mkdtempSync(join(root, "schema-"));
	const file = join(dir, "schema.sqlite");
	const skip = new Set(keepOut);
	const db = new SqliteConnection(file);
	try {
		db.transaction(() => {
			for (const type of ORDER)
				for (const row of rows)
					if (
						row.type === type &&
						row.sql !== null &&
						!skip.has(row.name) &&
						!skip.has(row.tbl_name)
					)
						db.exec(row.sql);
		})();
	} finally {
		db.close();
	}
	return { file, drop: () => rmSync(dir, { recursive: true, force: true }) };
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

export const plural = (n: number, one: string): string =>
	`${n} ${one}${n === 1 ? "" : "s"}`;

export type Count = (sql: string) => Promise<number>;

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

export async function pushSchema(
	cwd: string,
	env: NodeJS.ProcessEnv,
	apply: (cur: SqliteSnapshot, fts: FtsDefinition[]) => Promise<void>,
): Promise<void> {
	return withMigrationLock(migrationLockPath(cwd), async () => {
		const { snapshot: cur, fts } = readSchemaSnapshot<SqliteSnapshot>(
			cwd,
			env,
			"sqlite",
		);
		refuseNamespaceCollisions(cur, fts);

		return apply(cur, fts);
	});
}
export interface PushPlan {
	held: SqliteSnapshot;
	statements: string[];
	rebuilt: ReadonlySet<string>;
	drops: SchemaDrops;
}

export async function planPush(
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
			[D1_MIGRATIONS_TABLE, HISTORY_TABLE, ...keepOut],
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

export function refuseResultCollisions(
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
		const db = new SqliteConnection(copy.file);
		let planned: MasterRow[];
		try {
			db.exec("PRAGMA foreign_keys = OFF");
			for (const statement of plan.statements) db.exec(statement);
			planned = db.prepare<MasterRow>(MASTER_SQL).all();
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

export async function approvePush(
	target: string,
	count: Count,
	plan: PushPlan,
	review: ReviewDrops,
): Promise<void> {
	const losses = await countLosses(count, plan.drops);
	if (losses.length === 0) return;
	await review([
		`Push src/schema to ${target}:`,
		...losses.map((l) => `  - ${l}`),
		`  (${plural(plan.statements.length, "statement")}; a renamed table or column is a drop and a create)`,
	]);
}
