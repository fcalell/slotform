import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type Column, getTableColumns, type Table } from "drizzle-orm";
import type { SeedEntry } from "../orm/seed.ts";

const MAX_PARAMS_PER_STATEMENT = 100;

export type SqlPrimitive =
	string | number | bigint | boolean | null | Uint8Array;

export type Query = (sql: string) => Promise<Array<Record<string, unknown>>>;

/** A foreign key; `child` and `parent` are the tables as SQL names them. */
export interface ForeignKey {
	child: string;
	from: string[];
	parent: string;
	to: string[];
	onDelete: string;
}

/** What a seed reads and writes differently in each database. */
export interface SeedDialect {
	literal(value: SqlPrimitive): string;
	identify(table: Table): { ref: string; keys: Column[] };
	keyRows(rows: string[]): string;
	readonly inserting: string;
	afterInsert(ref: string, keys: string[]): string[];
	readForeignKeys(query: Query): Promise<ForeignKey[]>;
}

/** One table's rows; `table` is its quoted SQL name. */
export interface TableSeedSpec {
	table: string;
	pkColumns: string[];
	rows: Array<Record<string, SqlPrimitive>>;
}

export function ident(name: string): string {
	return `"${name.replace(/"/g, '""')}"`;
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
	{ literal, inserting }: SeedDialect,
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
				`INSERT INTO ${table} (${columnList})${inserting} VALUES ${values}${conflict};`,
			);
		}
	}
	return statements;
}

export function pruneWhere(
	spec: TableSeedSpec,
	{ literal, keyRows }: SeedDialect,
): string | null {
	const { pkColumns, rows } = spec;
	if (rows.length === 0 || pkColumns.length === 0) return null;
	const [single] = pkColumns;
	if (pkColumns.length === 1 && single !== undefined) {
		const keep = rows.map((r) => literal(cell(r, single))).join(", ");
		return `${ident(single)} NOT IN (${keep})`;
	}
	const target = pkColumns.map(ident).join(", ");
	const keep = rows.map(
		(r) => `(${pkColumns.map((c) => literal(cell(r, c))).join(", ")})`,
	);
	return `(${target}) NOT IN (${keyRows(keep)})`;
}

function seedStatements(
	specs: TableSeedSpec[],
	dialect: SeedDialect,
	{ prune }: { prune: boolean },
): string[] {
	const statements: string[] = [];
	for (const spec of specs) {
		if (spec.rows.length === 0) continue;
		const keys = spec.pkColumns.length > 0 ? spec.pkColumns : null;
		statements.push(...insertStatements(spec.table, spec.rows, keys, dialect));
		const where = prune ? pruneWhere(spec, dialect) : null;
		if (where !== null)
			statements.push(`DELETE FROM ${spec.table} WHERE ${where};`);
		statements.push(...dialect.afterInsert(spec.table, spec.pkColumns));
	}
	return statements;
}

function tableToSpec(
	table: Table,
	rows: Array<Record<string, unknown>>,
	dialect: SeedDialect,
): TableSeedSpec {
	const columns = getTableColumns(table);
	const { ref, keys } = dialect.identify(table);

	const byJsKey = new Map<string, (typeof columns)[string]>(
		Object.entries(columns),
	);

	const pkNames = new Set(keys.map((column) => column.name));

	const specRows = rows.map((row, i) => {
		const out: Record<string, SqlPrimitive> = {};
		for (const [jsKey, value] of Object.entries(row)) {
			const column = byJsKey.get(jsKey);
			if (!column) {
				throw new Error(`Seed for table ${ref}: unknown column "${jsKey}"`);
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
					`Seed row ${i} for table ${ref} is missing primary key column "${pk}" — ` +
						"seed rows must carry their primary key so they can be upserted idempotently.",
				);
			}
		}
		return out;
	});

	return { table: ref, pkColumns: [...pkNames], rows: specRows };
}

interface LoadedSeed {
	specs: TableSeedSpec[];
	prune: boolean;
}

async function loadSeed(
	cwd: string,
	dialect: SeedDialect,
): Promise<LoadedSeed | null> {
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
		specs: (entries as SeedEntry[]).map((e) =>
			tableToSpec(e.table, e.rows, dialect),
		),
		prune: mod.prune === true,
	};
}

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
				`src/schema/seed.ts seeds the table ${spec.table} twice; give each table one seedTable()`,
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
					`src/schema/seed.ts has two rows of ${spec.table} with the key ${key}`,
				);
			keys.add(key);
		}
	}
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
		const childWhere = `${columnList(key.from)} IN (SELECT ${key.to.map(ident).join(", ")} FROM ${table} WHERE ${where})`;
		const rows = Number(
			(
				await query(
					`SELECT count(*) AS n FROM ${key.child} WHERE ${childWhere}`,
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

export type PruneEffects = Array<Pick<SeedTablePlan, "deletes" | "effects">>;

export async function pruneEffects(
	query: Query,
	specs: TableSeedSpec[],
	dialect: SeedDialect,
): Promise<PruneEffects> {
	let keys: ForeignKey[] | null = null;
	const effects: PruneEffects = [];
	for (const spec of specs) {
		const where = pruneWhere(spec, dialect);
		const deletes =
			where === null
				? 0
				: Number(
						(
							await query(
								`SELECT count(*) AS n FROM ${spec.table} WHERE ${where}`,
							)
						)[0]?.n ?? 0,
					);
		if (where === null || deletes === 0) {
			effects.push({ deletes, effects: [] });
			continue;
		}
		keys ??= await dialect.readForeignKeys(query);
		effects.push({
			deletes,
			effects: await effectsOf(query, keys, spec.table, where, [spec.table]),
		});
	}
	return effects;
}

/** Refuses, before any write, a pruning plan whose effect on the database is no longer the one reviewed. */
export async function requireUnchanged(
	query: Query,
	plan: SeedPlan,
	dialect: SeedDialect,
): Promise<void> {
	if (!plan.prune) return;
	const reviewed = plan.tables.map(({ deletes, effects }) => ({
		deletes,
		effects,
	}));
	const now = await pruneEffects(query, plan.specs, dialect);
	if (JSON.stringify(now) !== JSON.stringify(reviewed))
		throw new Error(
			"The database changed since this seed was reviewed: nothing was seeded. Review it again.",
		);
}

/** The seed's effect on one store, read once: what each table receives and, when `prune` is asked, how many rows it would delete there and what those deletions do through foreign keys. Null without `src/schema/seed.ts`. */
export async function seedPlan(
	cwd: string,
	dialect: SeedDialect,
	{ prune, fresh }: { prune: boolean; fresh: boolean },
	effectsOn: (specs: TableSeedSpec[]) => Promise<PruneEffects>,
): Promise<SeedPlan | null> {
	const seed = await loadSeed(cwd, dialect);
	if (seed === null) return null;
	assertDistinct(seed.specs);
	const keyless = seed.specs.filter(
		(s) => s.pkColumns.length === 0 && s.rows.length > 0,
	);
	if (!fresh && keyless.length > 0)
		throw new Error(
			`Seeding ${keyless.map((s) => s.table).join(", ")} needs a primary key: without one a seed can only insert duplicates into a database that already holds rows`,
		);
	const pruning = prune && seed.prune;
	const read =
		pruning && seed.specs.some((spec) => pruneWhere(spec, dialect) !== null)
			? await effectsOn(seed.specs)
			: seed.specs.map(() => ({ deletes: 0, effects: [] }));
	return {
		tables: seed.specs.map((spec, at) => ({
			table: spec.table,
			rows: spec.rows.length,
			deletes: read[at]?.deletes ?? 0,
			effects: read[at]?.effects ?? [],
		})),
		prune: pruning,
		statements: seedStatements(seed.specs, dialect, { prune: pruning }),
		specs: seed.specs,
	};
}

const plural = (n: number, one: string): string =>
	`${n} ${one}${n === 1 ? "" : "s"}`;

function describeEffect({ table, rows, action }: SeedEffect): string {
	return action === "blocks"
		? `${plural(rows, "row")} of ${table} still point at them, so the seed fails`
		: `${plural(rows, "row")} of ${table} ${action}`;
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
