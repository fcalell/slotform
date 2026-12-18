import { getTableColumns, getTableName, type SQL, sql } from "drizzle-orm";
import {
	integer,
	real,
	type SQLiteColumn,
	type SQLiteTable,
	type SQLiteViewWithSelection,
	sqliteView,
	text,
} from "drizzle-orm/sqlite-core";

export const FTS_KEY_NAME = "@slotform/db/fts";
export const FTS_KEY = Symbol.for(FTS_KEY_NAME);

const STATEMENT_BREAKPOINT = "--> statement-breakpoint";

export const FTS_REGISTRY = "__slotform_fts";

export interface FtsDefinition {
	name: string;
	content: string;
	columns: string[];
	create: string;
	triggers: { name: string; sql: string }[];
	hash: string;
}

export interface FtsTableOptions<
	TContent extends SQLiteTable,
	TColumn extends keyof TContent["_"]["columns"] & string,
> {
	content: TContent;
	columns: readonly [TColumn, ...TColumn[]];
	prefix?: readonly number[];
	tokenize?: string;
	rowid?: keyof TContent["_"]["columns"] & string;
}

type FtsColumn<TName extends string, TKey extends string> = SQLiteColumn<{
	name: TKey;
	tableName: TName;
	dataType: "string";
	columnType: "SQLiteText";
	data: string;
	driverParam: string;
	notNull: false;
	hasDefault: false;
	isPrimaryKey: false;
	isAutoincrement: false;
	hasRuntimeDefault: false;
	enumValues: [string, ...string[]];
	baseColumn: never;
	identity: undefined;
	generated: undefined;
}>;

type FtsNumber<TName extends string, TKey extends string> = SQLiteColumn<{
	name: TKey;
	tableName: TName;
	dataType: "number";
	columnType: "SQLiteInteger";
	data: number;
	driverParam: number;
	notNull: true;
	hasDefault: false;
	isPrimaryKey: false;
	isAutoincrement: false;
	hasRuntimeDefault: false;
	enumValues: undefined;
	baseColumn: never;
	identity: undefined;
	generated: undefined;
}>;

export type FtsTable<
	TName extends string,
	TColumn extends string,
> = SQLiteViewWithSelection<
	TName,
	true,
	{ [K in TColumn]: FtsColumn<TName, K> } & {
		rowid: FtsNumber<TName, "rowid">;
		rank: SQLiteColumn<{
			name: "rank";
			tableName: TName;
			dataType: "number";
			columnType: "SQLiteReal";
			data: number;
			driverParam: number;
			notNull: true;
			hasDefault: false;
			isPrimaryKey: false;
			isAutoincrement: false;
			hasRuntimeDefault: false;
			enumValues: undefined;
			baseColumn: never;
			identity: undefined;
			generated: undefined;
		}>;
	}
> & { readonly [FTS_KEY]: FtsDefinition };

const q = (name: string): string => `\`${name.replace(/`/g, "``")}\``;

const TRIGGER_EVENTS = ["ai", "ad", "au"] as const;
const triggerName = (
	name: string,
	event: (typeof TRIGGER_EVENTS)[number],
): string => `${name}_${event}`;
const str = (value: string): string => `'${value.replace(/'/g, "''")}'`;

function fnv1a(input: string): string {
	let h = 0x811c9dc5;
	for (let i = 0; i < input.length; i++) {
		h ^= input.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return (h >>> 0).toString(16).padStart(8, "0");
}

function buildFtsDefinition(input: {
	name: string;
	content: string;
	columns: string[];
	rowid: string;
	prefix: readonly number[];
	tokenize: string;
}): FtsDefinition {
	const { name, content, columns, rowid, prefix, tokenize } = input;
	const cols = columns.map(q).join(", ");
	const options = [
		`content=${q(content)}`,
		`content_rowid=${q(rowid)}`,
		...(prefix.length > 0 ? [`prefix=${str(prefix.join(" "))}`] : []),
		`tokenize=${str(tokenize)}`,
	];
	const create = `CREATE VIRTUAL TABLE ${q(name)} USING fts5(${cols}, ${options.join(", ")})`;

	const fresh = (row: "new" | "old") =>
		[`${row}.${q(rowid)}`, ...columns.map((c) => `${row}.${q(c)}`)].join(", ");
	const target = `${q(name)}(${q(name)}, ${q("rowid")}, ${cols})`;
	const add = `INSERT INTO ${q(name)}(${q("rowid")}, ${cols}) VALUES (${fresh("new")});`;
	const remove = `INSERT INTO ${target} VALUES ('delete', ${fresh("old")});`;
	const watched = [rowid, ...columns].map(q).join(", ");

	const body = {
		ai: `AFTER INSERT ON ${q(content)} BEGIN\n\t${add}\nEND`,
		ad: `AFTER DELETE ON ${q(content)} BEGIN\n\t${remove}\nEND`,
		au: `AFTER UPDATE OF ${watched} ON ${q(content)} BEGIN\n\t${remove}\n\t${add}\nEND`,
	};
	const triggers = TRIGGER_EVENTS.map((event) => {
		const trigger = triggerName(name, event);
		return {
			name: trigger,
			sql: `CREATE TRIGGER ${q(trigger)} ${body[event]}`,
		};
	});

	const hash = fnv1a([create, ...triggers.map((t) => t.sql)].join("\n"));
	return { name, content, columns, create, triggers, hash };
}

const dropTriggers = (name: string): string[] =>
	TRIGGER_EVENTS.map(
		(event) => `DROP TRIGGER IF EXISTS ${q(triggerName(name, event))};`,
	);

const triggersAndRebuild = (def: FtsDefinition): string[] => [
	...def.triggers.map((t) => `${t.sql};`),
	`INSERT INTO ${q(def.name)}(${q(def.name)}) VALUES ('rebuild');`,
];

const registryTable = `CREATE TABLE IF NOT EXISTS ${q(FTS_REGISTRY)} (${q("name")} text PRIMARY KEY NOT NULL, ${q("hash")} text NOT NULL);`;

const register = (def: FtsDefinition): string[] => [
	registryTable,
	`INSERT INTO ${q(FTS_REGISTRY)}(${q("name")}, ${q("hash")}) VALUES (${str(def.name)}, ${str(def.hash)}) ON CONFLICT(${q("name")}) DO UPDATE SET ${q("hash")} = excluded.${q("hash")};`,
];

export const ftsUnregister = (name: string): string[] => [
	registryTable,
	`DELETE FROM ${q(FTS_REGISTRY)} WHERE ${q("name")} = ${str(name)};`,
];

const creationStatements = (def: FtsDefinition): string[] => [
	`${def.create};`,
	...triggersAndRebuild(def),
	...register(def),
];

const resyncStatements = (def: FtsDefinition): string[] => [
	...dropTriggers(def.name),
	...triggersAndRebuild(def),
];

export const createsFtsTriggers = (sql: string, def: FtsDefinition): boolean =>
	def.triggers.every((t) => sql.includes(t.sql));

const ftsMarker = (def: Pick<FtsDefinition, "name" | "hash">): string =>
	`-- slotform:fts ${def.name} ${def.hash}`;

const ftsDropMarker = (name: string): string => `-- slotform:fts-drop ${name}`;

const join = (statements: string[]): string =>
	`${statements.join(`\n${STATEMENT_BREAKPOINT}\n`)}\n`;

export function ftsMigrationSql(
	def: FtsDefinition,
	{ replace }: { replace: boolean },
): string {
	const head = replace
		? [...dropTriggers(def.name), `DROP TABLE IF EXISTS ${q(def.name)};`]
		: [];
	return `${ftsMarker(def)}\n${join([...head, ...creationStatements(def)])}`;
}

export const ftsDropStatements = (name: string): string[] => [
	...dropTriggers(name),
	`DROP TABLE IF EXISTS ${q(name)};`,
	...ftsUnregister(name),
];

export function ftsDropMigrationSql(name: string): string {
	return `${ftsDropMarker(name)}\n${join(ftsDropStatements(name))}`;
}

export function ftsResyncSql(def: FtsDefinition): string {
	return join(resyncStatements(def));
}

export function ftsConvergeStatements(
	def: FtsDefinition,
	state: { table: string | null; triggers: Map<string, string> },
): string[] {
	const tableOk = state.table === def.create;
	const triggersOk = def.triggers.every(
		(t) => state.triggers.get(t.name) === t.sql,
	);
	if (tableOk && triggersOk) return register(def);
	if (tableOk) return [...resyncStatements(def), ...register(def)];
	return [
		...dropTriggers(def.name),
		`DROP TABLE IF EXISTS ${q(def.name)};`,
		...creationStatements(def),
	];
}

export const ftsShadowTables = (name: string): string[] =>
	["data", "idx", "docsize", "config", "content"].map((s) => `${name}_${s}`);

function rowidColumn(
	content: SQLiteTable,
	columns: Record<string, SQLiteColumn>,
	explicit: string | undefined,
): string {
	const table = getTableName(content);
	if (explicit !== undefined) {
		const column = columns[explicit];
		if (!column) {
			throw new Error(`ftsTable: "${table}" has no column "${explicit}"`);
		}
		if (
			column.dataType !== "number" ||
			column.columnType !== "SQLiteInteger" ||
			!column.notNull ||
			!(column.primary || column.isUnique)
		) {
			throw new Error(
				`ftsTable: the rowid column "${explicit}" of "${table}" must be an integer, not null and unique (\`integer().notNull().unique()\`), so each index row addresses exactly one row`,
			);
		}
		return column.name;
	}
	const keys = Object.values(columns).filter(
		(c) => c.primary && c.dataType === "number",
	);
	const [only] = keys;
	if (keys.length !== 1 || !only) {
		throw new Error(
			`ftsTable: "${table}" needs a single integer primary key to address rows in the index (SQLite renumbers the implicit rowid of other tables on VACUUM, which would orphan the index). Add \`id: integer("id").primaryKey()\`, or name an integer unique column with \`rowid\`.`,
		);
	}
	return only.name;
}

export function ftsTable<
	const TName extends string,
	TContent extends SQLiteTable,
	TColumn extends keyof TContent["_"]["columns"] & string,
>(
	name: TName,
	options: FtsTableOptions<TContent, TColumn>,
): FtsTable<TName, TColumn> {
	const contentColumns = getTableColumns(options.content) as Record<
		string,
		SQLiteColumn
	>;
	const dbNames: string[] = [];
	const selection: Record<string, unknown> = {};
	for (const key of options.columns) {
		const column = contentColumns[key];
		if (!column) {
			throw new Error(
				`ftsTable "${name}": "${getTableName(options.content)}" has no column "${key}"`,
			);
		}
		dbNames.push(column.name);
		selection[key] = text(column.name);
	}
	for (const length of options.prefix ?? []) {
		if (!Number.isInteger(length) || length < 1) {
			throw new Error(
				`ftsTable "${name}": a prefix length is a positive integer, got ${length}`,
			);
		}
	}

	const definition = buildFtsDefinition({
		name,
		content: getTableName(options.content),
		columns: dbNames,
		rowid: rowidColumn(options.content, contentColumns, options.rowid),
		prefix: options.prefix ?? [],
		tokenize: options.tokenize ?? "unicode61 remove_diacritics 2",
	});

	selection.rowid = integer("rowid").notNull();
	selection.rank = real("rank").notNull();

	const view = sqliteView(
		name,
		selection as Record<string, never>,
	).existing() as unknown as FtsTable<TName, TColumn>;
	Object.defineProperty(view, FTS_KEY, { value: definition });
	return view;
}

export function match(
	fts: { readonly [FTS_KEY]: FtsDefinition },
	query: string,
) {
	return sql`${sql.identifier(fts[FTS_KEY].name)} MATCH ${query}`;
}

export function bm25<TName extends string, TColumn extends string>(
	fts: FtsTable<TName, TColumn>,
	weights?: Partial<Record<TColumn, number>>,
): SQL<number> {
	const def = fts[FTS_KEY];
	const name = sql.identifier(def.name);
	if (!weights) return sql<number>`bm25(${name})`;
	const view = fts as unknown as Record<string, SQLiteColumn>;
	const values = Object.keys(weights).map((key) => {
		const column = view[key];
		if (!column) throw new Error(`bm25: "${def.name}" has no column "${key}"`);
		return [
			column.name,
			(weights as Record<string, number>)[key] ?? 1,
		] as const;
	});
	const byName = new Map(values);
	const list = def.columns.map((c) => byName.get(c) ?? 1);
	return sql<number>`bm25(${name}, ${sql.join(
		list.map((w) => sql.raw(String(Number(w)))),
		sql.raw(", "),
	)})`;
}

export function highlight<TName extends string, TColumn extends string>(
	fts: FtsTable<TName, TColumn>,
	column: TColumn,
	open: string,
	close: string,
): SQL<string> {
	const def = fts[FTS_KEY];
	const index = def.columns.indexOf(
		((fts as unknown as Record<string, SQLiteColumn>)[column] as SQLiteColumn)
			.name,
	);
	return sql<string>`highlight(${sql.identifier(def.name)}, ${sql.raw(String(index))}, ${open}, ${close})`;
}

export function ftsQuery(
	input: string,
	{ prefix = true }: { prefix?: boolean } = {},
): string | null {
	const words = input.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
	if (words.length === 0) return null;
	return words
		.map((w, i) => `"${w}"${prefix && i === words.length - 1 ? "*" : ""}`)
		.join(" ");
}
