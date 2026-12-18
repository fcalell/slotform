import { createHash, createHmac } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { LOCAL_PERSIST } from "@slotform/cloudflare";
import { HISTORY_TABLE, migrationSetProblems } from "../sqlite/history.ts";
import type { MigrationRun } from "../sqlite/migrate.ts";
import type { ResolvedDbOptions } from "../types.ts";
import {
	assertSqliteDriver,
	runDrizzleKit,
	writeDrizzleConfig,
} from "./drizzle-kit.ts";
import {
	applyFtsLocal,
	ftsKeepOut,
	loadFtsDefinitions,
	migratedFts,
	pendingFtsMigrations,
	resyncRecreatedContent,
} from "./fts.ts";
import { DB_KIT_DIR, migrationFiles, migrationsDir } from "./layout.ts";
import { migrationLockPath, withMigrationLock } from "./lock.ts";
import {
	columnsBefore,
	copyOnlyExisting,
	expressionIndexes,
} from "./recreate.ts";
import { executeSql, MIGRATIONS_TABLE, migrationsApply } from "./wrangler.ts";

export function sqliteFile(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): string {
	const named = scratch ?? env[options.fileVar];
	const file = named ? named : options.path;
	if (!file) {
		throw new Error(
			`No sqlite file: set ${options.fileVar} or the \`path\` option of db()`,
		);
	}
	return resolve(cwd, file);
}

export function localTarget(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
): string {
	return options.dialect === "sqlite"
		? sqliteFile(cwd, options, env)
		: "the local D1";
}

function sqliteLocalUrl(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): string {
	const url = sqliteFile(cwd, options, env, scratch);
	mkdirSync(dirname(url), { recursive: true });
	return url;
}

const MINIFLARE_D1_DIR = `${LOCAL_PERSIST}/v3/d1/miniflare-D1DatabaseObject`;

function miniflareD1Path(cwd: string, databaseId: string): string {
	const key = createHash("sha256")
		.update("miniflare-D1DatabaseObject")
		.digest();
	const nameHmac = createHmac("sha256", key)
		.update(databaseId)
		.digest()
		.subarray(0, 16);
	const hmac = createHmac("sha256", key)
		.update(nameHmac)
		.digest()
		.subarray(0, 16);
	const id = Buffer.concat([nameHmac, hmac]).toString("hex");
	return join(cwd, MINIFLARE_D1_DIR, `${id}.sqlite`);
}

function ensureMiniflareD1(
	cwd: string,
	databaseId: string,
	env: NodeJS.ProcessEnv,
): string {
	const path = miniflareD1Path(cwd, databaseId);
	if (existsSync(path)) return path;
	executeSql(cwd, databaseId, "local", "SELECT 1", env);
	if (!existsSync(path)) {
		throw new Error(
			"Could not materialize the local D1 database. Run `slotform dev` once, then retry.",
		);
	}
	return path;
}

export async function pushSchemaLocal(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
): Promise<void> {
	assertSqliteDriver();
	return withMigrationLock(migrationLockPath(cwd), async () => {
		const configDir = join(cwd, DB_KIT_DIR);
		mkdirSync(configDir, { recursive: true });

		const dbUrl =
			options.dialect === "d1"
				? ensureMiniflareD1(cwd, options.databaseId ?? "", env)
				: sqliteLocalUrl(cwd, options, env);

		const configPath = join(configDir, "drizzle.config.ts");
		const fts = loadFtsDefinitions(cwd, env);
		const keepOut = ftsKeepOut(resolve(cwd, dbUrl), fts);
		writeDrizzleConfig(configPath, {
			schema: "./src/schema/index.ts",
			dbCredentials: { url: dbUrl },
			tablesFilter: [MIGRATIONS_TABLE, HISTORY_TABLE, ...keepOut].map(
				(t) => `!${t}`,
			),
		});

		runDrizzleKit(cwd, ["push", "--config", configPath], env);
		applyFtsLocal(resolve(cwd, dbUrl), fts);
	});
}

export async function generateMigrations(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	{ custom = false, name }: { custom?: boolean; name?: string } = {},
): Promise<Array<{ name: string; sql: string }>> {
	return withMigrationLock(migrationLockPath(cwd), async () => {
		const dir = migrationsDir(cwd, options);
		const broken = existsSync(dir) ? migrationSetProblems(dir) : [];
		if (broken.length > 0)
			throw new Error(
				[
					`Not generating over an incomplete migration set in ${dir}:`,
					...broken.map((p) => `  - ${p}`),
				].join("\n"),
			);
		const existing = new Set(migrationFiles(dir));

		const configDir = join(cwd, DB_KIT_DIR);
		mkdirSync(configDir, { recursive: true });

		const configPath = join(configDir, "drizzle-generate.config.ts");
		writeDrizzleConfig(configPath, {
			schema: "./src/schema/index.ts",
			out: options.migrations,
		});

		const kit = ["generate", "--config", configPath];
		const newSql = (): string[] =>
			migrationFiles(dir).filter((f) => !existing.has(f));

		if (custom) {
			runDrizzleKit(
				cwd,
				[...kit, "--custom", ...(name ? ["--name", name] : [])],
				env,
				{ createOnConflict: true },
			);
			return newSql().map((entry) => ({
				name: entry,
				sql: readFileSync(join(dir, entry), "utf-8"),
			}));
		}

		const before = columnsBefore(dir);
		runDrizzleKit(cwd, kit, env, { createOnConflict: true });

		const fts = loadFtsDefinitions(cwd, env);
		const after = columnsBefore(dir);
		for (const entry of newSql()) {
			const file = join(dir, entry);
			const sql = readFileSync(file, "utf-8");
			const synced = resyncRecreatedContent(
				expressionIndexes(copyOnlyExisting(sql, before), after),
				fts,
			);
			if (synced !== sql) writeFileSync(file, synced, "utf-8");
		}
		for (const pending of pendingFtsMigrations(fts, migratedFts(dir))) {
			const before = new Set(newSql());
			runDrizzleKit(cwd, [...kit, "--custom", "--name", pending.name], env, {
				createOnConflict: true,
			});
			const [created] = newSql().filter((f) => !before.has(f));
			if (!created)
				throw new Error(`Could not write migration ${pending.name}`);
			writeFileSync(join(dir, created), pending.sql, "utf-8");
		}

		return newSql().map((entry) => ({
			name: entry,
			sql: readFileSync(join(dir, entry), "utf-8"),
		}));
	});
}

export async function applyMigrationsRemote(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
): Promise<void> {
	if (options.dialect === "sqlite") {
		throw new Error("Remote migrations not supported for sqlite dialect");
	}

	const databaseName = options.databaseId;
	if (!databaseName) {
		throw new Error("Cannot apply remote migrations: no databaseId configured");
	}

	return withMigrationLock(migrationLockPath(cwd), async () => {
		migrationsApply(cwd, databaseName, "remote", env);
	});
}

export async function applyMigrationsLocal(
	cwd: string,
	options: ResolvedDbOptions,
	env: NodeJS.ProcessEnv,
	scratch?: string,
): Promise<MigrationRun | null> {
	if (options.dialect === "sqlite") {
		assertSqliteDriver();
		const { applySqliteMigrations } = await import("../sqlite/migrate.ts");
		return applySqliteMigrations(
			sqliteFile(cwd, options, env, scratch),
			migrationsDir(cwd, options),
		);
	}
	const databaseName = options.databaseId;
	if (!databaseName) {
		throw new Error("Cannot apply local migrations: no databaseId configured");
	}
	return withMigrationLock(migrationLockPath(cwd), async () => {
		migrationsApply(cwd, databaseName, "local", env, scratch);
		return null;
	});
}
