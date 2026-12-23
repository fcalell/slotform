import type { NodePgQueryResultHKT } from "drizzle-orm/node-postgres";
import type { PgDatabase } from "drizzle-orm/pg-core";

export type {
	PgColumn,
	PgColumnBuilderBase,
	PgTableExtraConfigValue,
	PgTableWithColumns,
} from "drizzle-orm/pg-core";
export {
	alias,
	bigint,
	bigserial,
	boolean,
	char,
	check,
	cidr,
	customType,
	date,
	doublePrecision,
	foreignKey,
	getMaterializedViewConfig,
	getTableConfig,
	getViewConfig,
	index,
	inet,
	integer,
	interval,
	json,
	jsonb,
	numeric,
	PgTable,
	pgEnum,
	pgMaterializedView,
	pgPolicy,
	pgRole,
	pgSchema,
	pgSequence,
	pgTable,
	pgTableCreator,
	pgView,
	primaryKey,
	real,
	serial,
	smallint,
	text,
	time,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

export * from "./operators.ts";
export type { SeedEntry } from "./seed.ts";
export { defineSeed, seedTable } from "./seed.ts";

/** The `context.db` of an app over `TSchema`, and the transaction `context.db.transaction` hands its callback, for code outside an operation's handler (a policy, a service) that takes either. */
export type Database<TSchema extends Record<string, unknown>> = PgDatabase<
	NodePgQueryResultHKT,
	TSchema
>;
