import { getTableName } from "drizzle-orm";
import { getTableConfig, type SQLiteTable } from "drizzle-orm/sqlite-core";
import {
	type ForeignKey,
	ident,
	type Query,
	type SeedDialect,
	type SqlPrimitive,
} from "../seed.ts";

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

export const SQLITE_SEED: SeedDialect = {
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
