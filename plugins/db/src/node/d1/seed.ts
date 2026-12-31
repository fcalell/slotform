import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { D1Settings } from "../../types.ts";
import {
	pruneEffects,
	type Query,
	requireUnchanged,
	type SeedPlan,
	seedPlan,
} from "../seed.ts";
import { SQLITE_SEED } from "../sqlite/seed.ts";
import { d1All, d1Transaction, type LocalD1, withLocalD1 } from "./local.ts";
import { type D1Store, executeSqlFile, queryD1 } from "./wrangler.ts";

const d1Query =
	(db: LocalD1): Query =>
	(sql) =>
		d1All<Record<string, unknown>>(db, sql);

export function planSeed(
	cwd: string,
	options: D1Settings,
	env: NodeJS.ProcessEnv,
	store: D1Store,
	mode: { prune: boolean; fresh: boolean },
) {
	return seedPlan(cwd, SQLITE_SEED, mode, async (specs) => {
		if (store.kind === "remote")
			return pruneEffects(
				async (sql) => queryD1(cwd, options.binding, store, sql, env),
				specs,
				SQLITE_SEED,
			);
		return withLocalD1(cwd, store.persist, options.binding, (db) =>
			pruneEffects(d1Query(db), specs, SQLITE_SEED),
		);
	});
}

export async function executeSeed(
	cwd: string,
	options: D1Settings,
	env: NodeJS.ProcessEnv,
	store: D1Store,
	plan: SeedPlan,
): Promise<void> {
	if (plan.statements.length === 0) return;
	if (store.kind === "remote") {
		const dir = mkdtempSync(join(tmpdir(), "slotform-seed-"));
		try {
			const file = join(dir, "seed.sql");
			writeFileSync(file, `${plan.statements.join("\n")}\n`, {
				encoding: "utf-8",
				mode: 0o600,
			});
			executeSqlFile(cwd, options.binding, store, file, env);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
		return;
	}
	await withLocalD1(cwd, store.persist, options.binding, async (db) => {
		await requireUnchanged(d1Query(db), plan, SQLITE_SEED);
		await d1Transaction(db, plan.statements);
	});
}
