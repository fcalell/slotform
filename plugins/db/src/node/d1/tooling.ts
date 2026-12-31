import type { FtsDefinition } from "../../fts.ts";
import type { D1Settings } from "../../types.ts";
import { migrationFiles, migrationsDir } from "../layout.ts";
import { migrationLockPath, withMigrationLock } from "../lock.ts";
import { ident } from "../seed.ts";
import { holdsRegistry, REGISTERED_SQL } from "../sqlite/fts.ts";
import { sqliteChecks, sqliteGenerator } from "../sqlite/migrations.ts";
import { describe, OBJECTS, type StoredObject } from "../sqlite/objects.ts";
import {
	approvePush,
	type Count,
	type PushPlan,
	planPush,
	plural,
	pushSchema,
	refuseResultCollisions,
	schemaOnlyCopy,
} from "../sqlite/push.ts";
import type { SqliteSnapshot } from "../sqlite/snapshot.ts";
import {
	type DatabaseTooling,
	NOTHING_COMMITTED,
	type ReviewDrops,
} from "../tooling.ts";
import {
	D1_ACTIONS,
	deleteActions,
	describeAction,
	warningsFor,
} from "./actions.ts";
import {
	applyFtsD1,
	d1All,
	d1Master,
	d1Transaction,
	ftsKeepOutD1,
	LOCAL_D1,
	type LocalD1,
	withLocalD1,
} from "./local.ts";
import { executeSeed, planSeed } from "./seed.ts";
import { type D1Store, d1Status, migrationsApply } from "./wrangler.ts";

async function pushLocalD1(
	cwd: string,
	env: NodeJS.ProcessEnv,
	db: LocalD1,
	cur: SqliteSnapshot,
	fts: FtsDefinition[],
	review: ReviewDrops,
): Promise<void> {
	const keepOut = await ftsKeepOutD1(db, fts);
	const rows = await d1Master(db);
	const copy = schemaOnlyCopy(cwd, rows, keepOut);
	let plan: PushPlan | null;
	try {
		plan = await planPush(cwd, env, copy.file, rows, keepOut, cur);
	} finally {
		copy.drop();
	}
	if (plan) {
		refuseResultCollisions(
			cwd,
			LOCAL_D1,
			rows,
			holdsRegistry(rows)
				? await d1All<{ name: string; hash: string }>(db, REGISTERED_SQL)
				: [],
			keepOut,
			plan,
			fts,
		);
		const count: Count = async (sql) =>
			(await d1All<{ n: number }>(db, sql))[0]?.n ?? 0;
		const removed: string[] = [];
		for (const a of deleteActions(plan.held, plan.rebuilt, plan.drops)) {
			const n = await count(
				`SELECT count(*) AS n FROM ${ident(a.table)} WHERE ${a.columns.map((c) => `${ident(c)} IS NOT NULL`).join(" AND ")}`,
			);
			if (n > 0) removed.push(`${plural(n, "row")}: ${describeAction(a)}`);
		}
		if (removed.length > 0)
			throw new Error(
				[
					`Pushing src/schema to ${LOCAL_D1} would delete or change rows no part of the change names; nothing was changed:`,
					...removed.map((r) => `  - ${r}`),
					D1_ACTIONS,
					"Empty those tables first, or run `slotform db reset` and let `slotform dev` seed again.",
				].join("\n"),
			);
		await approvePush(LOCAL_D1, count, plan, review);
		await d1Transaction(db, plan.statements);
	}
	await applyFtsD1(db, fts);
}

function dropStatements(objects: StoredObject[]): string[] {
	const rank = (o: StoredObject): number =>
		o.type === "trigger"
			? 0
			: o.type === "view"
				? 1
				: /^CREATE VIRTUAL TABLE/i.test(o.sql ?? "")
					? 2
					: 3;
	return [...objects]
		.sort((a, b) => rank(a) - rank(b))
		.map((o) => `DROP ${o.type.toUpperCase()} IF EXISTS ${ident(o.name)}`);
}

export function d1Tooling(
	cwd: string,
	options: D1Settings,
	env: NodeJS.ProcessEnv,
): DatabaseTooling {
	const local: D1Store = { kind: "local", persist: options.persist };
	const apply = (store: Extract<D1Store, { kind: "local" }>) =>
		withMigrationLock(migrationLockPath(cwd), async () => {
			migrationsApply(cwd, options.binding, store, env);
			return null;
		});
	return {
		target: () => LOCAL_D1,
		push: (review) =>
			pushSchema(cwd, env, (cur, fts) =>
				withLocalD1(cwd, options.persist, options.binding, (db) =>
					pushLocalD1(cwd, env, db, cur, fts, review),
				),
			),
		generate: sqliteGenerator(cwd, options, env, warningsFor),
		apply: () => apply(local),
		status: () => d1Status(cwd, options.binding, local, env),
		checks: sqliteChecks(cwd, options, env),
		reset: (review) =>
			withMigrationLock(migrationLockPath(cwd), async () => {
				const objects = await withLocalD1(
					cwd,
					options.persist,
					options.binding,
					(db) => d1All<StoredObject>(db, OBJECTS),
				);
				if (objects.length === 0) return;
				await review([
					`Reset drops every object of the local D1 ${options.databaseId}: ${describe(objects)}.`,
					"Other local Worker state (other databases, KV, R2, Durable Objects) is untouched. Recovery: none once dropped.",
				]);
				await withLocalD1(cwd, options.persist, options.binding, async (db) => {
					const now = await d1All<StoredObject>(db, OBJECTS);
					if (JSON.stringify(now) !== JSON.stringify(objects))
						throw new Error(
							"The local D1 changed since this reset was reviewed: nothing was dropped. Review it again.",
						);
					await d1Transaction(db, dropStatements(objects));
				});
			}),
		planSeed: ({ prune }) =>
			planSeed(cwd, options, env, local, { prune, fresh: false }),
		executeSeed: (plan) => executeSeed(cwd, options, env, local, plan),
		async scratch({ state }) {
			if (migrationFiles(migrationsDir(cwd, options)).length === 0)
				throw new Error(NOTHING_COMMITTED);
			const scratch: D1Store = { kind: "local", persist: state };
			await apply(scratch);
			const plan = await planSeed(cwd, options, env, scratch, {
				prune: true,
				fresh: true,
			});
			if (plan) await executeSeed(cwd, options, env, scratch, plan);
			return { env: {} };
		},
	};
}
