import { existsSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { FTS_KEY_NAME, type FtsDefinition, ftsShadowTables } from "../fts.ts";
import type { MigrationDialect } from "../migrations/history.ts";
import { runCommand } from "./exec.ts";
import type { FolderFormat } from "./layout.ts";

interface SnapshotColumn {
	name: string;
	type: string;
	primaryKey: boolean;
	notNull: boolean;
	autoincrement?: boolean;
	default?: unknown;
	generated?: { type: "stored" | "virtual"; as: string };
}

interface SnapshotForeignKey {
	name: string;
	tableFrom: string;
	columnsFrom: string[];
	tableTo: string;
	columnsTo: string[];
	onUpdate?: string;
	onDelete?: string;
}

interface SnapshotTable {
	name: string;
	columns: Record<string, SnapshotColumn>;
	indexes: Record<
		string,
		{ name: string; columns: string[]; isUnique: boolean; where?: string }
	>;
	foreignKeys: Record<string, SnapshotForeignKey>;
	compositePrimaryKeys: Record<string, { name?: string; columns: string[] }>;
	uniqueConstraints: Record<string, { name: string; columns: string[] }>;
	checkConstraints: Record<string, { name: string; value: string }>;
}

/** drizzle-kit's snapshot of a SQLite schema (version 6), as its migration folders store it. */
export interface SqliteSnapshot {
	version: "6";
	dialect: "sqlite";
	id: string;
	prevId: string;
	tables: Record<string, SnapshotTable>;
	views: Record<string, { isExisting?: boolean }>;
	enums: Record<string, never>;
	_meta: { tables: Record<string, string>; columns: Record<string, string> };
	internal?: {
		indexes?: Record<
			string,
			{ columns: Record<string, { isExpression?: boolean }> }
		>;
	};
}

interface KitApi {
	generateSQLiteMigration(
		prev: SqliteSnapshot,
		cur: SqliteSnapshot,
	): Promise<string[]>;
}

const MARK = "@@slotform-schema@@";

const LOADER = `
const [schemaUrl, ormUrl, sqliteUrl, postgresUrl, dialect, ftsKey, kitApi, ownedJson] = process.argv.slice(1);
const mod = await import(schemaUrl);
const owned = new Set();
for (const spec of JSON.parse(ownedJson)) for (const value of Object.values(await import(spec))) owned.add(value);
const { is } = await import(ormUrl);
const { SQLiteTable, SQLiteView } = await import(sqliteUrl);
const { PgTable, PgView, PgMaterializedView } = await import(postgresUrl);
const kinds = { sqlite: [SQLiteTable, SQLiteView], postgresql: [PgTable, PgView, PgMaterializedView] };
const declared = (dialect) => Object.entries(mod)
	.filter(([, value]) => kinds[dialect].some((kind) => is(value, kind)));
const foreign = declared(dialect === "sqlite" ? "postgresql" : "sqlite").map(([name]) => name).sort();
const entities = declared(dialect)
	.filter(([, value]) => !owned.has(value))
	.map(([name]) => name)
	.sort();
const fts = [];
for (const value of Object.values(mod)) {
	const def = value?.[Symbol.for(ftsKey)];
	if (def && !fts.includes(def)) fts.push(def);
}
let snapshot = null;
if (kitApi && foreign.length === 0 && (dialect === "sqlite" || fts.length === 0)) {
	const { createRequire } = await import("node:module");
	const kit = createRequire(kitApi)(kitApi);
	snapshot = await (dialect === "sqlite" ? kit.generateSQLiteDrizzleJson(mod) : kit.generateDrizzleJson(mod));
}
process.stdout.write("\\n${MARK}" + JSON.stringify({ entities, foreign, fts, snapshot }));
`;

/** What the app's `src/schema` declares, read from its resolved exports: the tables and views it declares by export name (not those a plugin's schema module owns), the full-text indexes, and, when asked, drizzle's snapshot of the schema. */
export interface SchemaRead<S> {
	entities: string[];
	fts: FtsDefinition[];
	snapshot: S | null;
}

const schemaFile = (cwd: string): string =>
	join(cwd, "src", "schema", "index.ts");

function kitEntry(): string {
	try {
		return realpathSync(
			createRequire(import.meta.url).resolve("drizzle-kit/api"),
		);
	} catch {
		throw new Error(
			"drizzle-kit is not installed: the db commands read the schema through it. Add it to the app's devDependencies (`pnpm add -D drizzle-kit`).",
		);
	}
}

export function drizzleKitDir(): string {
	return dirname(kitEntry());
}

const ORM: Record<MigrationDialect, string> = {
	sqlite: "@slotform/db/orm",
	postgresql: "@slotform/db/orm/postgres",
};

function refuseOtherDialect(
	dialect: MigrationDialect,
	read: { foreign: string[]; fts: FtsDefinition[] },
): void {
	if (read.foreign.length > 0)
		throw new Error(
			`src/schema declares ${read.foreign.map((name) => `"${name}"`).join(", ")} for another database: this app's tables are declared with ${ORM[dialect]}, and a plugin's are re-exported from the module that plugin contributes for it.`,
		);
	if (dialect === "postgresql" && read.fts.length > 0)
		throw new Error(
			`src/schema declares the full-text index ${read.fts.map((def) => `"${def.name}"`).join(", ")} with ftsTable(), which is SQLite's: on PostgreSQL index a tsvector (the db guide's \`postgres\` page).`,
		);
}

export function readSchema<S = SqliteSnapshot>(
	cwd: string,
	env: NodeJS.ProcessEnv,
	{
		dialect,
		snapshot,
		owned = [],
	}: {
		dialect: MigrationDialect;
		snapshot: boolean;
		owned?: readonly string[];
	},
): SchemaRead<S> | null {
	const file = schemaFile(cwd);
	if (!existsSync(file)) return null;
	const { stdout } = runCommand(
		process.execPath,
		[
			"--input-type=module",
			"-e",
			LOADER,
			pathToFileURL(file).href,
			import.meta.resolve("drizzle-orm"),
			import.meta.resolve("drizzle-orm/sqlite-core"),
			import.meta.resolve("drizzle-orm/pg-core"),
			dialect,
			FTS_KEY_NAME,
			snapshot ? kitEntry() : "",
			JSON.stringify(owned),
		],
		cwd,
		env,
	);
	const at = stdout.lastIndexOf(MARK);
	if (at < 0)
		throw new Error(`Could not read ${file}: its module printed no schema`);
	const { foreign, ...read } = JSON.parse(
		stdout.slice(at + MARK.length),
	) as SchemaRead<S> & { foreign: string[] };
	refuseOtherDialect(dialect, { foreign, fts: read.fts });
	return read;
}

/** The schema snapshot of `src/schema`, refusing a schema with no file. */
export function readSchemaSnapshot<S = SqliteSnapshot>(
	cwd: string,
	env: NodeJS.ProcessEnv,
	dialect: MigrationDialect,
): { snapshot: S; fts: FtsDefinition[] } {
	const read = readSchema<S>(cwd, env, { dialect, snapshot: true });
	if (!read?.snapshot)
		throw new Error("No src/schema/index.ts: there is no schema to compare.");
	return { snapshot: read.snapshot, fts: read.fts };
}

export function kitApi<T>(): T {
	return createRequire(import.meta.url)(kitEntry()) as T;
}

const kit = (): KitApi => kitApi<KitApi>();

export const EMPTY_SNAPSHOT: SqliteSnapshot = {
	version: "6",
	dialect: "sqlite",
	id: "00000000-0000-0000-0000-000000000000",
	prevId: "",
	tables: {},
	views: {},
	enums: {},
	_meta: { tables: {}, columns: {} },
};

export const SQLITE: FolderFormat<SqliteSnapshot> = {
	dialect: "sqlite",
	version: "6",
	empty: EMPTY_SNAPSHOT,
};

const subset = (names: string[], kept: ReadonlySet<string>): boolean =>
	names.every((n) => kept.has(n));

const only = <T>(
	record: Record<string, T>,
	keep: (value: T, name: string) => boolean,
): Record<string, T> =>
	Object.fromEntries(
		Object.entries(record).filter(([name, value]) => keep(value, name)),
	);

const isExpression = (snapshot: SqliteSnapshot, index: string): boolean =>
	Object.values(snapshot.internal?.indexes?.[index]?.columns ?? {}).some(
		(column) => column.isExpression === true,
	);

const same = (a: unknown, b: unknown): boolean =>
	JSON.stringify(a) === JSON.stringify(b);

function retained(prev: SqliteSnapshot, cur: SqliteSnapshot): SqliteSnapshot {
	const tables: SqliteSnapshot["tables"] = {};
	for (const [name, table] of Object.entries(prev.tables)) {
		const next = cur.tables[name];
		if (!next) continue;
		const columns = only(table.columns, (_, column) => column in next.columns);
		const kept = new Set(Object.keys(columns));
		const narrowed = kept.size < Object.keys(table.columns).length;
		tables[name] = {
			...table,
			columns,
			indexes: only(table.indexes, (index, at) =>
				isExpression(prev, at) ? !narrowed : subset(index.columns, kept),
			),
			foreignKeys: only(
				table.foreignKeys,
				(fk) =>
					subset(fk.columnsFrom, kept) &&
					fk.tableTo in cur.tables &&
					fk.columnsTo.every(
						(c) => c in (cur.tables[fk.tableTo]?.columns ?? {}),
					),
			),
			compositePrimaryKeys: only(table.compositePrimaryKeys, (pk) =>
				subset(pk.columns, kept),
			),
			uniqueConstraints: only(table.uniqueConstraints, (unique) =>
				subset(unique.columns, kept),
			),
			checkConstraints: narrowed
				? only(table.checkConstraints, (check, at) =>
						same(check, next.checkConstraints[at]),
					)
				: table.checkConstraints,
		};
	}
	return {
		...prev,
		tables,
		views: same(prev.tables, cur.tables)
			? only(prev.views, (_, name) => name in cur.views)
			: {},
		_meta: { tables: {}, columns: {} },
	};
}

function reshaped(
	mid: SqliteSnapshot,
	cur: SqliteSnapshot,
	late: ReadonlySet<string>,
): SqliteSnapshot {
	const tables: SqliteSnapshot["tables"] = {};
	for (const [name, held] of Object.entries(mid.tables)) {
		const next = cur.tables[name];
		if (!next) continue;
		if (late.has(name)) {
			tables[name] = held;
			continue;
		}
		const kept = new Set(Object.keys(held.columns));
		tables[name] = {
			...next,
			columns: only(next.columns, (_, column) => kept.has(column)),
			indexes: only(next.indexes, (index, at) =>
				isExpression(cur, at)
					? same(held.indexes[at], index)
					: subset(index.columns, kept),
			),
			foreignKeys: only(
				next.foreignKeys,
				(fk) =>
					subset(fk.columnsFrom, kept) &&
					subset(
						fk.columnsTo,
						new Set(Object.keys(mid.tables[fk.tableTo]?.columns ?? {})),
					),
			),
			compositePrimaryKeys: only(next.compositePrimaryKeys, (pk) =>
				subset(pk.columns, kept),
			),
			uniqueConstraints: only(next.uniqueConstraints, (unique) =>
				subset(unique.columns, kept),
			),
			checkConstraints: only(
				held.checkConstraints,
				(_, check) => check in next.checkConstraints,
			),
		};
	}
	return { ...cur, tables, views: mid.views };
}

function widened(altered: SqliteSnapshot, cur: SqliteSnapshot): SqliteSnapshot {
	const tables: SqliteSnapshot["tables"] = {};
	for (const [name, next] of Object.entries(cur.tables)) {
		const base = altered.tables[name];
		if (!base) {
			tables[name] = next;
			continue;
		}
		tables[name] = {
			...base,
			columns: Object.fromEntries(
				Object.entries(next.columns).map(([column, def]) => [
					column,
					base.columns[column] ?? {
						...def,
						primaryKey: false,
						autoincrement: false,
						notNull: def.notNull && def.default !== undefined,
					},
				]),
			),
			indexes: only(
				next.indexes,
				(_, at) => !isExpression(cur, at) || at in base.indexes,
			),
			foreignKeys: {
				...base.foreignKeys,
				...only(
					next.foreignKeys,
					(fk) =>
						fk.columnsFrom.length === 1 &&
						!((fk.columnsFrom[0] ?? "") in base.columns),
				),
			},
		};
	}
	return { ...cur, tables, views: altered.views };
}

function withoutExpressionIndexes(
	snapshot: SqliteSnapshot,
	of: ReadonlySet<string>,
): SqliteSnapshot {
	return {
		...snapshot,
		tables: Object.fromEntries(
			Object.entries(snapshot.tables).map(([name, table]) => [
				name,
				of.has(name)
					? {
							...table,
							indexes: only(
								table.indexes,
								(_, at) => !isExpression(snapshot, at),
							),
						}
					: table,
			]),
		),
	};
}

const rebuildsAs = (table: string): string =>
	`ALTER TABLE \`__new_${table}\` RENAME TO \`${table}\`;`;

/** A change from `prev` to `cur`: its statements, and the tables it rebuilds (copies into a new table, then drops and renames). */
export interface StagedChange {
	statements: string[];
	rebuilt: ReadonlySet<string>;
}

async function diffStages(
	stages: SqliteSnapshot[],
): Promise<StagedChange & { rebuiltLast: ReadonlySet<string> }> {
	const api = kit();
	const statements: string[] = [];
	const rebuilt = new Set<string>();
	let rebuiltLast = new Set<string>();
	for (let at = 1; at < stages.length; at++) {
		const from = stages[at - 1];
		const to = stages[at];
		if (!from || !to) continue;
		const out = await api.generateSQLiteMigration(from, to);
		rebuiltLast = new Set(
			Object.keys(to.tables).filter((table) => out.includes(rebuildsAs(table))),
		);
		for (const table of rebuiltLast) rebuilt.add(table);
		statements.push(...out);
	}
	return { statements, rebuilt, rebuiltLast };
}

function stagesOf(
	prev: SqliteSnapshot,
	cur: SqliteSnapshot,
	late: ReadonlySet<string>,
): SqliteSnapshot[] {
	const mid = retained(prev, cur);
	const altered = reshaped(mid, cur, late);
	return [
		prev,
		{ ...prev, views: mid.views },
		mid,
		altered,
		widened(altered, cur),
		cur,
	];
}

/**
 * The statements that take a database from `prev` to `cur`, in stages so drizzle-kit is only ever asked what it answers correctly. Everything `cur` no longer has is dropped first, so no stage has a rename to ask about; when a table changes, every view goes first and comes back last, since SQLite refuses to rebuild a table a view reads. The kept columns then take their new definitions, so a rebuild copies only columns the table has; new tables and columns come after, a new column added plain, and its key, its `NOT NULL` without a default and the constraints that may read it come last, where a rebuild copies every column. A table the last stage rebuilds anyway skips the earlier one. A rebuilt table's expression indexes are created after the rebuild, which writes them as columns otherwise. A renamed table or column is a drop and a create, which the data-loss review names.
 */
export async function stagedChange(
	prev: SqliteSnapshot,
	cur: SqliteSnapshot,
): Promise<StagedChange> {
	let stages = stagesOf(prev, cur, new Set());
	let change = await diffStages(stages);
	if (change.rebuiltLast.size > 0) {
		stages = stagesOf(prev, cur, change.rebuiltLast);
		change = await diffStages(stages);
	}
	const losing = new Set(
		[...change.rebuilt].filter((table) =>
			stages.some((stage) =>
				Object.keys(stage.tables[table]?.indexes ?? {}).some((index) =>
					isExpression(stage, index),
				),
			),
		),
	);
	if (losing.size === 0) return change;
	return diffStages([
		prev,
		...stages.slice(1).map((stage) => withoutExpressionIndexes(stage, losing)),
		cur,
	]);
}

/** What a change from `prev` to `cur` removes: whole tables and views, and the columns of the tables it keeps. */
export interface SchemaDrops {
	tables: string[];
	columns: { table: string; column: string }[];
	views: string[];
}

export function schemaDrops(
	prev: Pick<SqliteSnapshot, "tables" | "views">,
	cur: Pick<SqliteSnapshot, "tables" | "views">,
): SchemaDrops {
	const tables = Object.keys(prev.tables)
		.filter((t) => !(t in cur.tables))
		.sort();
	const columns: { table: string; column: string }[] = [];
	for (const [table, def] of Object.entries(prev.tables)) {
		const next = cur.tables[table];
		if (!next) continue;
		for (const column of Object.keys(def.columns))
			if (!(column in next.columns)) columns.push({ table, column });
	}
	columns.sort(
		(a, b) =>
			a.table.localeCompare(b.table) || a.column.localeCompare(b.column),
	);
	const views = Object.entries(prev.views)
		.filter(([v, view]) => !view.isExisting && !(v in cur.views))
		.map(([v]) => v)
		.sort();
	return { tables, columns, views };
}

export const dropLines = (drops: SchemaDrops): string[] => [
	...drops.tables.map((t) => `drops the table "${t}"`),
	...drops.columns.map(
		({ table, column }) => `drops the column "${column}" of "${table}"`,
	),
	...drops.views.map((v) => `drops the view "${v}"`),
];

/** Every name the schema puts in SQLite's one namespace of tables, views and indexes that two declarations share, each with what declares it. */
export function namespaceCollisions(
	snapshot: SqliteSnapshot,
	fts: FtsDefinition[],
): string[] {
	const owners = new Map<string, string[]>();
	const claim = (name: string, by: string) => {
		const key = name.toLowerCase();
		owners.set(key, [...(owners.get(key) ?? []), by]);
	};
	for (const [name, table] of Object.entries(snapshot.tables)) {
		claim(name, `the table "${name}"`);
		for (const index of Object.keys(table.indexes))
			claim(index, `the index "${index}" of "${name}"`);
		for (const unique of Object.keys(table.uniqueConstraints))
			claim(unique, `the unique constraint "${unique}" of "${name}"`);
	}
	for (const [name, view] of Object.entries(snapshot.views))
		if (!view.isExisting) claim(name, `the view "${name}"`);
	for (const def of fts) {
		claim(def.name, `the full-text index "${def.name}"`);
		for (const shadow of ftsShadowTables(def.name))
			claim(
				shadow,
				`the full-text index "${def.name}" (its table "${shadow}")`,
			);
	}
	return [...owners.values()]
		.filter((by) => by.length > 1)
		.map((by) => by.join(" and "));
}

export function refuseNamespaceCollisions(
	snapshot: SqliteSnapshot,
	fts: FtsDefinition[],
): void {
	const collisions = namespaceCollisions(snapshot, fts);
	if (collisions.length === 0) return;
	throw new Error(
		[
			"src/schema gives one name to two objects, which SQLite keeps in one namespace; nothing was written:",
			...collisions.map((c) => `  - ${c}`),
			"Rename one of them.",
		].join("\n"),
	);
}

/** The statement that creates each expression index of `snapshot`, by index name, as drizzle-kit writes it. */
export async function expressionIndexSql(
	snapshot: SqliteSnapshot,
): Promise<Map<string, string>> {
	const api = kit();
	const out = new Map<string, string>();
	for (const [name, table] of Object.entries(snapshot.tables)) {
		const bare = withoutExpressionIndexes(snapshot, new Set([name]));
		for (const [index, def] of Object.entries(table.indexes)) {
			if (!isExpression(snapshot, index)) continue;
			const [statement] = await api.generateSQLiteMigration(bare, {
				...bare,
				tables: {
					...bare.tables,
					[name]: {
						...table,
						indexes: { ...bare.tables[name]?.indexes, [index]: def },
					},
				},
			});
			if (statement) out.set(index, statement);
		}
	}
	return out;
}
