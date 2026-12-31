import { existsSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { FTS_KEY_NAME, type FtsDefinition } from "../fts.ts";
import type { MigrationDialect } from "../migrations/history.ts";
import { runCommand } from "./exec.ts";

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
			`src/schema declares the full-text index ${read.fts.map((def) => `"${def.name}"`).join(", ")} with ftsTable(), which is SQLite's: on PostgreSQL index a tsvector.`,
		);
}

export function readSchema<S>(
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
export function readSchemaSnapshot<S>(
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
