import { randomUUID } from "node:crypto";
import type { D1Settings } from "../../types.ts";
import { migrationFiles, migrationsDir } from "../layout.ts";
import { D1_MIGRATIONS_TABLE } from "../sqlite/objects.ts";
import { migrationsApply, queryD1 } from "./wrangler.ts";

const LOCK_TABLE = "_slotform_migration_lock";

type Remote = { kind: "remote"; environment: string | null };

function applied(
	cwd: string,
	binding: string,
	store: Remote,
	env: NodeJS.ProcessEnv,
): string[] {
	const [table] = queryD1(
		cwd,
		binding,
		store,
		`SELECT name FROM sqlite_master WHERE type = 'table' AND name = '${D1_MIGRATIONS_TABLE}'`,
		env,
	);
	if (!table) return [];
	return queryD1(
		cwd,
		binding,
		store,
		`SELECT name FROM ${D1_MIGRATIONS_TABLE} ORDER BY id`,
		env,
	).map((row) => String(row.name).replace(/\.sql$/, ""));
}

/** The committed migrations the deployed D1 has not run, read from its own history: refuses when that history is not a prefix of the committed ones (another checkout applied a migration this one lacks, or the order differs). */
export function remotePending(
	cwd: string,
	settings: D1Settings,
	dir: string,
	environment: string | null,
	env: NodeJS.ProcessEnv,
): { applied: string[]; pending: string[] } {
	const store: Remote = { kind: "remote", environment };
	const committed = migrationFiles(dir).map((file) =>
		file.replace(/\.sql$/, ""),
	);
	const done = applied(cwd, settings.binding, store, env);
	const strange = done.findIndex((name, at) => committed[at] !== name);
	if (strange !== -1) {
		throw new Error(
			`The deployed database ran ${done[strange]} as migration ${strange + 1}, where this checkout has ${committed[strange] ?? "none"}. Its history is ${done.join(", ")}. Bring this checkout up to the migrations already applied before deploying.`,
		);
	}
	return { applied: done, pending: committed.slice(done.length) };
}

/** Applies the pending migrations to the deployed D1 under a lock row held in that database, so a second operator or checkout is refused rather than racing; reads the remote history before and after and reports what ran, including the part that ran when the apply failed. */
export async function applyMigrationsRemote(
	cwd: string,
	settings: D1Settings,
	env: NodeJS.ProcessEnv,
	environment: string | null,
): Promise<{ before: string[]; ran: string[] }> {
	const dir = migrationsDir(cwd, settings);
	const store: Remote = { kind: "remote", environment };
	const { binding } = settings;
	const holder = randomUUID();
	queryD1(
		cwd,
		binding,
		store,
		`CREATE TABLE IF NOT EXISTS ${LOCK_TABLE} (id INTEGER PRIMARY KEY CHECK (id = 1), holder TEXT NOT NULL, since TEXT NOT NULL)`,
		env,
	);
	queryD1(
		cwd,
		binding,
		store,
		`INSERT OR IGNORE INTO ${LOCK_TABLE} (id, holder, since) VALUES (1, '${holder}', datetime('now'))`,
		env,
	);
	const [lock] = queryD1(
		cwd,
		binding,
		store,
		`SELECT holder, since FROM ${LOCK_TABLE} WHERE id = 1`,
		env,
	);
	if (lock?.holder !== holder) {
		throw new Error(
			`Another apply has held the deployed database's migrations since ${String(lock?.since)} UTC. Wait for it; if no apply is running, release it with \`wrangler d1 execute ${binding} --remote --command "DELETE FROM ${LOCK_TABLE}"\`.`,
		);
	}
	try {
		const { applied: before, pending } = remotePending(
			cwd,
			settings,
			dir,
			environment,
			env,
		);
		if (pending.length === 0) return { before, ran: [] };
		try {
			migrationsApply(cwd, binding, store, env);
		} catch (error) {
			const now = applied(cwd, binding, store, env);
			const ran = now.slice(before.length);
			throw new Error(
				`${error instanceof Error ? error.message : String(error)}\nApplied before: ${before.length}. Ran now: ${ran.length ? ran.join(", ") : "none"}. Still pending: ${pending.slice(ran.length).join(", ")}. A rerun resumes after the last applied migration.`,
			);
		}
		const after = remotePending(cwd, settings, dir, environment, env);
		if (after.pending.length > 0) {
			throw new Error(
				`wrangler reported success, but the deployed database still lacks ${after.pending.join(", ")}.`,
			);
		}
		return { before, ran: after.applied.slice(before.length) };
	} finally {
		queryD1(
			cwd,
			binding,
			store,
			`DELETE FROM ${LOCK_TABLE} WHERE holder = '${holder}'`,
			env,
		);
	}
}
