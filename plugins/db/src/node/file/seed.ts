import { existsSync } from "node:fs";
import { SqliteConnection } from "../../sqlite/connection.ts";
import {
	pruneEffects,
	type Query,
	requireUnchanged,
	type SeedPlan,
	seedPlan,
} from "../seed.ts";
import { SQLITE_SEED } from "../sqlite/seed.ts";

function sqliteQuery(db: SqliteConnection): Query {
	return async (sql) => db.prepare<Record<string, unknown>>(sql).all();
}

export function planSeed(
	cwd: string,
	file: string,
	options: { prune: boolean; fresh: boolean },
) {
	return seedPlan(cwd, SQLITE_SEED, options, async (specs) => {
		if (!existsSync(file))
			return specs.map(() => ({ deletes: 0, effects: [] }));
		const db = new SqliteConnection(file, { readOnly: true });
		try {
			return await pruneEffects(sqliteQuery(db), specs, SQLITE_SEED);
		} finally {
			db.close();
		}
	});
}

export async function executeSeed(file: string, plan: SeedPlan): Promise<void> {
	if (plan.statements.length === 0) return;
	const db = new SqliteConnection(file);
	try {
		db.exec("BEGIN IMMEDIATE");
		try {
			await requireUnchanged(sqliteQuery(db), plan, SQLITE_SEED);
			db.exec(plan.statements.join("\n"));
			db.exec("COMMIT");
		} catch (error) {
			db.exec("ROLLBACK");
			throw error;
		}
	} finally {
		db.close();
	}
}
