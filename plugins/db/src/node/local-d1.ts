import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { GENERATED_DIR } from "@slotform/cli";
import { LOCAL_PERSIST } from "@slotform/cloudflare";
import type { FtsDefinition } from "../fts.ts";
import {
	type FtsState,
	ftsIntegrityChecks,
	ftsState,
	holdsRegistry,
	MASTER_SQL,
	type MasterRow,
	REGISTERED_SQL,
	refuseCollisions,
	TRIGGERS_SQL,
	verifyFtsTriggers,
} from "./fts.ts";
import { DB_KIT_DIR } from "./layout.ts";
import { openSqlite } from "./sqlite.ts";

interface D1Statement {
	all<T>(): Promise<{ results: T[] }>;
}

export interface LocalD1 {
	prepare(sql: string): D1Statement;
	batch(statements: D1Statement[]): Promise<unknown[]>;
}

interface PlatformProxy {
	env: Record<string, unknown>;
	dispose(): Promise<void>;
}

interface Wrangler {
	getPlatformProxy(options: {
		configPath: string;
		persist: { path: string };
		remoteBindings: boolean;
	}): Promise<PlatformProxy>;
}

export const LOCAL_D1 = "the local D1";

async function loadWrangler(cwd: string): Promise<Wrangler> {
	let entry: string;
	try {
		entry = createRequire(join(cwd, "package.json")).resolve("wrangler");
	} catch {
		throw new Error(
			"wrangler is not installed: the local D1 is reached through it. Add it to the app's devDependencies (`pnpm add -D wrangler`).",
		);
	}
	return (await import(pathToFileURL(entry).href)) as Wrangler;
}

export async function withLocalD1<T>(
	cwd: string,
	binding: string,
	use: (db: LocalD1) => Promise<T>,
): Promise<T> {
	const wrangler = await loadWrangler(cwd);
	const proxy = await wrangler.getPlatformProxy({
		configPath: join(cwd, GENERATED_DIR, "wrangler.toml"),
		persist: { path: join(cwd, LOCAL_PERSIST, "v3") },
		remoteBindings: false,
	});
	try {
		const db = proxy.env[binding] as LocalD1 | undefined;
		if (!db)
			throw new Error(
				`The generated wrangler config binds no D1 as "${binding}": run \`slotform generate\`.`,
			);
		return await use(db);
	} finally {
		await proxy.dispose();
	}
}

export async function d1All<T>(db: LocalD1, sql: string): Promise<T[]> {
	return (await db.prepare(sql).all<T>()).results;
}

export async function d1Transaction(
	db: LocalD1,
	statements: string[],
): Promise<void> {
	if (statements.length === 0) return;
	await db.batch(
		["PRAGMA defer_foreign_keys = on", ...statements].map((s) => db.prepare(s)),
	);
}

export const d1Master = (db: LocalD1): Promise<MasterRow[]> =>
	d1All<MasterRow>(db, MASTER_SQL);

async function d1FtsState(
	db: LocalD1,
	declared: FtsDefinition[],
): Promise<FtsState> {
	const rows = await d1Master(db);
	return ftsState(
		rows,
		holdsRegistry(rows)
			? await d1All<{ name: string; hash: string }>(db, REGISTERED_SQL)
			: [],
		declared,
	);
}

export async function ftsKeepOutD1(
	db: LocalD1,
	declared: FtsDefinition[],
): Promise<string[]> {
	const state = await d1FtsState(db, declared);
	refuseCollisions(LOCAL_D1, state.collisions);
	return state.keepOut;
}

export async function applyFtsD1(
	db: LocalD1,
	declared: FtsDefinition[],
): Promise<void> {
	const state = await d1FtsState(db, declared);
	refuseCollisions(LOCAL_D1, state.collisions);
	await d1Transaction(db, [
		...state.statements,
		...ftsIntegrityChecks(declared),
	]);
	verifyFtsTriggers(
		await d1All<{ name: string; sql: string }>(db, TRIGGERS_SQL),
		declared,
	);
}

const ORDER = ["table", "index", "view"];

export function schemaOnlyCopy(
	cwd: string,
	rows: MasterRow[],
	keepOut: string[],
): { file: string; drop: () => void } {
	const root = join(cwd, DB_KIT_DIR);
	mkdirSync(root, { recursive: true });
	const dir = mkdtempSync(join(root, "d1-"));
	const file = join(dir, "schema.sqlite");
	const skip = new Set(keepOut);
	const db = openSqlite(file);
	try {
		db.transaction(() => {
			for (const type of ORDER)
				for (const row of rows)
					if (
						row.type === type &&
						row.sql !== null &&
						!skip.has(row.name) &&
						!skip.has(row.tbl_name)
					)
						db.exec(row.sql);
		})();
	} finally {
		db.close();
	}
	return { file, drop: () => rmSync(dir, { recursive: true, force: true }) };
}
