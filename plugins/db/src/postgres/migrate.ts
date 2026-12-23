import {
	MigrationRefused,
	type MigrationRun,
	type MigrationState,
	readMigrations,
} from "../migrations/history.ts";
import {
	HISTORY,
	HISTORY_SCHEMA,
	HistoryUnreadable,
	readState,
} from "./history.ts";
import { DatabaseRefused } from "./refused.ts";
import { changing, isLockWait, withConnection } from "./session.ts";
import { targetOf } from "./url.ts";

/** Reads, without writing, which migrations of `folder` the PostgreSQL database `url` names has applied. */
export async function inspectPostgresMigrations(
	url: string,
	folder: string,
): Promise<MigrationState> {
	const migrations = readMigrations(folder, "postgresql");
	return withConnection(url, (client) => readState(client, migrations));
}

/** Refuses a database whose applied migrations are not exactly `folder`'s, or that cannot be reached or read, with the cause; it writes nothing. */
export async function requireMigrated(
	url: string,
	folder: string,
): Promise<void> {
	const target = targetOf(url);
	const refuse = (
		reason: "schema-missing" | "schema-incomplete" | "schema-different",
		message: string,
	) => new DatabaseRefused(reason, `${target}: ${message}`);
	const { applied, pending, divergence } = await inspectPostgresMigrations(
		url,
		folder,
	).catch((error: unknown) => {
		throw error instanceof HistoryUnreadable
			? new DatabaseRefused("schema-unreadable", `${target}: ${error.message}`)
			: error;
	});
	if (divergence !== null) throw refuse("schema-different", divergence);
	if (pending.length === 0) return;
	const apply =
		"apply them with a role that owns the schema (`slotform db apply`, or `applyPostgresMigrations`), then start again";
	if (applied.length === 0)
		throw refuse("schema-missing", `no migration is applied; ${apply}`);
	throw refuse(
		"schema-incomplete",
		`${pending.join(", ")} not applied after ${applied.at(-1)}; ${apply}`,
	);
}

const RECORD = [
	`create schema if not exists "${HISTORY_SCHEMA}"`,
	`create table if not exists ${HISTORY} (id serial primary key, hash text not null, created_at bigint not null)`,
	`grant usage on schema "${HISTORY_SCHEMA}" to public`,
	`grant select on ${HISTORY} to public`,
];

/**
 * Applies the pending migrations of `folder` to the PostgreSQL database `url` names, as one
 * transaction that holds the database's migration lock from reading its history to commit, so a
 * second process waits and then finds the work done. The role needs the right to create in the
 * database; the history it writes, `drizzle.__drizzle_migrations`, is readable by every role and
 * writable by this one alone. A history that is not a prefix of the folder refuses before any change.
 */
export async function applyPostgresMigrations(
	url: string,
	folder: string,
): Promise<MigrationRun> {
	const migrations = readMigrations(folder, "postgresql");
	const target = targetOf(url);
	return withConnection(url, async (client) => {
		try {
			return await changing(client, async () => {
				const before = await readState(client, migrations);
				if (before.divergence !== null)
					throw new MigrationRefused(target, before.divergence, before);
				if (before.pending.length === 0) return { before, ran: [] };
				for (const statement of RECORD) await client.query(statement);
				for (const migration of migrations.slice(before.applied.length)) {
					for (const statement of migration.statements)
						try {
							await client.query(statement);
						} catch (error) {
							if (isLockWait(error)) throw error;
							const why =
								error instanceof Error ? error.message : String(error);
							throw new MigrationRefused(
								target,
								`${migration.tag} failed (${why}); nothing of this run was applied`,
								before,
							);
						}
					await client.query(
						`insert into ${HISTORY} (hash, created_at) values ($1, $2)`,
						[migration.hash, migration.when],
					);
				}
				return { before, ran: before.pending };
			});
		} catch (error) {
			if (!isLockWait(error)) throw error;
			throw new MigrationRefused(
				target,
				"another session holds a lock this run needs; nothing was changed. Run again once it finishes: the database is read again then.",
				await readState(client, migrations),
			);
		}
	});
}

export type {
	MigrationRun,
	MigrationState,
} from "../migrations/history.ts";
export { MigrationRefused } from "../migrations/history.ts";
export type { RefusedReason } from "./refused.ts";
export { DatabaseRefused } from "./refused.ts";
