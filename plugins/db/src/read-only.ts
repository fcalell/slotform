import {
	createTableRelationsHelpers,
	type ExtractTablesWithRelations,
	extractTablesRelationalConfig,
	type SQL,
	type TablesRelationalConfig,
} from "drizzle-orm";
import {
	type SQLiteAsyncDialect,
	SQLiteSession,
	type SQLiteSyncDialect,
} from "drizzle-orm/sqlite-core";

export const WRITES = ["insert", "update", "delete"] as const;

function refuse(name: PropertyKey): never {
	throw new Error(
		`A query called db.${String(name)}: a query reads and changes nothing. Define the operation with mutation().`,
	);
}

export function readOnly<T extends object>(
	db: T,
	refused: readonly PropertyKey[],
): T {
	return new Proxy(db, {
		get(target, name) {
			if (refused.includes(name)) return () => refuse(name);
			const value: unknown = Reflect.get(target, name, target);
			return typeof value === "function" ? value.bind(target) : value;
		},
	});
}

const readers = new WeakMap<object, object>();

export function pairClients<T extends object>(writer: T, reader: T): T {
	readers.set(writer, readOnly(reader, [...WRITES, "run", "transaction"]));
	return writer;
}

export function readingClient<T extends object>(writer: T): T {
	const reader = readers.get(writer);
	if (!reader) throw new Error("No query client for this database.");
	return reader as T;
}

export function relations<T extends Record<string, unknown>>(fullSchema: T) {
	const { tables, tableNamesMap } = extractTablesRelationalConfig<
		ExtractTablesWithRelations<T>
	>(fullSchema, createTableRelationsHelpers);
	return { fullSchema, schema: tables, tableNamesMap };
}

export function querySession<
	Kind extends "sync" | "async",
	Run,
	Full extends Record<string, unknown>,
	Tables extends TablesRelationalConfig,
>(
	driver: SQLiteSession<Kind, Run, Full, Tables>,
	dialect: { sync: SQLiteSyncDialect; async: SQLiteAsyncDialect }[Kind],
	guard: "authorizer" | "builders",
) {
	const checked = new WeakMap<object, ReturnType<typeof driver.prepareQuery>>();
	const session = new (class extends SQLiteSession<Kind, Run, Full, Tables> {
		prepareQuery(...args: Parameters<typeof driver.prepareQuery>) {
			const [, fields, method, arrays, mapper, metadata] = args;
			if (metadata && metadata.type !== "select") refuse(metadata.type);
			const relational = fields === undefined && arrays && mapper !== undefined;
			if (
				guard === "builders" &&
				(method === "run" || (!metadata && !relational))
			)
				throw new Error(
					"A D1 query needs a Drizzle select, relational read or count.",
				);
			const prepared = driver.prepareQuery(...args);
			const read = readOnly(prepared, ["run", "stmt"]);
			if (guard === "builders") {
				Object.freeze(prepared.getQuery());
				checked.set(read, prepared);
			}
			return read;
		}

		override count(query: SQL) {
			return driver.count(query);
		}

		transaction(): never {
			return refuse("transaction");
		}
	})(dialect);
	return { session, checked };
}
