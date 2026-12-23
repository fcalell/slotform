import { type Column, is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import type { Client } from "pg";
import { changing, withConnection } from "../../postgres/session.ts";
import {
	type ForeignKey,
	ident,
	pruneEffects,
	type Query,
	requireUnchanged,
	type SeedDialect,
	type SeedPlan,
	type SqlPrimitive,
	seedPlan,
} from "../seed.ts";

function literal(value: SqlPrimitive): string {
	if (value === null) return "NULL";
	if (typeof value === "boolean" || typeof value === "bigint")
		return String(value);
	if (typeof value === "number") return `'${value}'`;
	if (value instanceof Uint8Array)
		return `'\\x${Buffer.from(value).toString("hex")}'`;
	const quoted = value.replace(/'/g, "''");
	return quoted.includes("\\")
		? `E'${quoted.replace(/\\/g, "\\\\")}'`
		: `'${quoted}'`;
}

const FOREIGN_KEYS = `select con.oid as id, cn.nspname as child_schema, c.relname as child, pn.nspname as parent_schema, p.relname as parent, con.confdeltype as on_delete, a.attname as "from", b.attname as "to"
from pg_catalog.pg_constraint con
join pg_catalog.pg_class c on c.oid = con.conrelid join pg_catalog.pg_namespace cn on cn.oid = c.relnamespace
join pg_catalog.pg_class p on p.oid = con.confrelid join pg_catalog.pg_namespace pn on pn.oid = p.relnamespace
cross join lateral unnest(con.conkey, con.confkey) with ordinality as k(child_column, parent_column, position)
join pg_catalog.pg_attribute a on a.attrelid = con.conrelid and a.attnum = k.child_column
join pg_catalog.pg_attribute b on b.attrelid = con.confrelid and b.attnum = k.parent_column
where con.contype = 'f' and con.conparentid = 0
order by cn.nspname, c.relname, con.conname, k.position`;

const ON_DELETE: Record<string, string> = {
	a: "NO ACTION",
	r: "RESTRICT",
	c: "CASCADE",
	n: "SET NULL",
	d: "SET DEFAULT",
};

const refIn = (schema: string, table: string): string =>
	schema === "public" ? ident(table) : `${ident(schema)}.${ident(table)}`;

async function readForeignKeys(query: Query): Promise<ForeignKey[]> {
	const keys = new Map<string, ForeignKey>();
	for (const row of await query(FOREIGN_KEYS)) {
		const id = String(row.id);
		const key = keys.get(id) ?? {
			child: refIn(String(row.child_schema), String(row.child)),
			from: [],
			parent: refIn(String(row.parent_schema), String(row.parent)),
			to: [],
			onDelete: ON_DELETE[String(row.on_delete)] ?? "NO ACTION",
		};
		key.from.push(String(row.from));
		key.to.push(String(row.to));
		keys.set(id, key);
	}
	return [...keys.values()];
}

const POSTGRES_SEED: SeedDialect = {
	literal,
	identify(table) {
		if (!is(table, PgTable))
			throw new Error(
				"src/schema/seed.ts seeds a table of another database: import seedTable and the tables' builders from @slotform/db/orm/postgres.",
			);
		const { name, schema, columns, primaryKeys } = getTableConfig(table);
		const keys: Column[] = [
			...columns.filter((column) => column.primary),
			...primaryKeys.flatMap((pk) => pk.columns),
		];
		return { ref: refIn(schema ?? "public", name), keys: [...new Set(keys)] };
	},
	keyRows: (rows) => rows.join(", "),
	inserting: " OVERRIDING SYSTEM VALUE",
	afterInsert: (ref, keys) =>
		keys.map(
			(key) =>
				`SELECT setval(s.name::regclass, (SELECT max(${ident(key)})::text::bigint FROM ${ref})) FROM (SELECT pg_get_serial_sequence('${ref.replace(/'/g, "''")}', '${key.replace(/'/g, "''")}') AS name) AS s WHERE s.name IS NOT NULL AND (SELECT max(${ident(key)})::text::bigint FROM ${ref}) > coalesce(pg_sequence_last_value(s.name::regclass), 0);`,
		),
	readForeignKeys,
};

const queryOn =
	(client: Client): Query =>
	async (sql) =>
		(await client.query<Record<string, unknown>>(sql)).rows;

export function planSeed(
	cwd: string,
	url: string,
	options: { prune: boolean; fresh: boolean },
): Promise<SeedPlan | null> {
	return seedPlan(cwd, POSTGRES_SEED, options, (specs) =>
		withConnection(url, (client) =>
			pruneEffects(queryOn(client), specs, POSTGRES_SEED),
		),
	);
}

export async function executeSeed(url: string, plan: SeedPlan): Promise<void> {
	if (plan.statements.length === 0) return;
	await withConnection(url, (client) =>
		changing(client, async () => {
			if (plan.prune) {
				const seeded = plan.specs.map((spec) => spec.table);
				const touched = plan.tables.flatMap((table) =>
					table.effects.map((effect) => effect.table),
				);
				await client.query(
					`lock table ${[...new Set([...seeded, ...touched])].join(", ")} in share row exclusive mode`,
				);
			}
			await requireUnchanged(queryOn(client), plan, POSTGRES_SEED);
			for (const statement of plan.statements) await client.query(statement);
		}),
	);
}
