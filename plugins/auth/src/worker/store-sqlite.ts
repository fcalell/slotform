import {
	and,
	type Column,
	getTableColumns,
	not,
	type SQL,
	sql,
} from "@slotform/db/orm";
import { apikey } from "../schema/devices.ts";
import * as identity from "../schema/index.ts";
import * as oauth from "../schema/oauth.ts";
import * as organization from "../schema/organization.ts";
import { passkey } from "../schema/passkey.ts";
import {
	type AuthStore,
	firstOf,
	type GuardedWrite,
	type Store,
} from "./store.ts";

function storedValue(column: Column, given: unknown): SQL {
	const value = given === undefined ? column.default : given;
	return value === undefined || value === null
		? sql`null`
		: sql`${sql.param(value, column)}`;
}

function conditional(
	db: Store,
	{ table, allowed, refused }: GuardedWrite,
): Store {
	return {
		select: (fields) => db.select(fields),
		insert: (into) => ({
			select: (query) => db.insert(into).select(query),
			values(row) {
				if (into !== table) return db.insert(into).values(row);
				const values = Object.entries(getTableColumns(table)).map(
					([key, column]) => storedValue(column, row[key]),
				);
				const written = db
					.insert(into)
					.select(sql`select ${sql.join(values, sql`, `)} where ${allowed}`);
				return {
					async returning(fields) {
						const rows = await written.returning(fields);
						if (rows.length === 0) throw refused();
						return rows;
					},
				};
			},
		}),
		update: (held) => ({
			set: (values) => ({
				where: (condition) =>
					db
						.update(held)
						.set(values)
						.where(held === table ? and(condition, allowed) : condition),
			}),
		}),
		delete: (held) => ({
			where: (condition) =>
				db
					.delete(held)
					.where(held === table ? and(condition, allowed) : condition),
		}),
	};
}

/** A SQLite file and D1 run one statement at a time, so a guarded write is a single statement that carries its condition. */
export const sqliteStore: AuthStore = {
	provider: "sqlite",
	tables: { ...identity, ...organization, ...oauth, passkey, apikey },
	async guard(db, write, run) {
		const result = await run(conditional(db, write));
		if (write.target === null) return result;
		const blocked = await firstOf(
			db
				.select({ found: sql`1` })
				.from(write.table)
				.where(and(write.target, not(write.allowed)))
				.limit(1),
		);
		if (blocked) throw write.refused();
		return result;
	},
};
