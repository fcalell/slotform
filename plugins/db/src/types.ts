import { z } from "zod";

export const D1_PLACEHOLDER_ID = "YOUR_D1_DATABASE_ID";

const migrations = z.string().default("./src/migrations");

const only = (owner: string) =>
	z.never({ error: `is an option of ${owner}` }).optional();

const ON_D1 = "the D1 database a cloudflare() app has";
const ON_SQLITE = '`dialect: "sqlite"`';
const ON_POSTGRES = '`dialect: "postgres"`';

const d1OptionsSchema = z.strictObject({
	dialect: z.undefined().optional(),
	databaseId: z.string().default(D1_PLACEHOLDER_ID),
	binding: z.string().default("DB_MAIN"),
	migrations,
	path: only(ON_SQLITE),
	fileVar: only(ON_SQLITE),
	urlVar: only(ON_POSTGRES),
	pool: only(ON_POSTGRES),
});

const sqliteOptionsSchema = z.strictObject({
	dialect: z.literal("sqlite"),
	path: z.string().default("./data/app.sqlite"),
	fileVar: z.string().default("DB_FILE"),
	migrations,
	databaseId: only(ON_D1),
	binding: only(ON_D1),
	urlVar: only(ON_POSTGRES),
	pool: only(ON_POSTGRES),
});

const poolSchema = z.strictObject({
	max: z.number().int().positive().optional(),
	connectionTimeout: z.number().int().positive().optional(),
	statementTimeout: z.number().int().positive().optional(),
});

const postgresOptionsSchema = z.strictObject({
	dialect: z.literal("postgres"),
	urlVar: z.string().default("DATABASE_URL"),
	pool: poolSchema.default({}),
	migrations,
	databaseId: only(ON_D1),
	binding: only(ON_D1),
	path: only(ON_SQLITE),
	fileVar: only(ON_SQLITE),
});

export const dbOptionsSchema = z.discriminatedUnion("dialect", [
	d1OptionsSchema,
	sqliteOptionsSchema,
	postgresOptionsSchema,
]);

export type DbOptions = z.input<typeof dbOptionsSchema>;

export type ResolvedDbOptions = z.output<typeof dbOptionsSchema>;

export type D1Settings = Omit<z.output<typeof d1OptionsSchema>, "dialect"> & {
	readonly dialect: "d1";
	readonly persist: string;
};

export type SqliteSettings = z.output<typeof sqliteOptionsSchema>;

export type PostgresSettings = z.output<typeof postgresOptionsSchema>;

export type SqliteFamily = D1Settings | SqliteSettings;

/** The one database target of an app, resolved from `db()`'s options and the server it runs on: `dialect` discriminates D1, a SQLite file and PostgreSQL. */
export type DbSettings = D1Settings | SqliteSettings | PostgresSettings;
