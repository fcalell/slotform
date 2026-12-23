import type { Client } from "pg";
import { connectionRefused, DatabaseRefused } from "./refused.ts";
import { connection, targetOf } from "./url.ts";

const OLDEST_MAJOR = 16;

async function requireVersion(client: Client, url: string): Promise<void> {
	const { rows } = await client.query<{ version: string }>(
		"select current_setting('server_version_num') as version",
	);
	const major = Math.floor(Number(rows[0]?.version) / 10_000);
	if (major >= OLDEST_MAJOR) return;
	throw new DatabaseRefused(
		"version",
		`${targetOf(url)}: the server runs PostgreSQL ${major}, and slotform needs ${OLDEST_MAJOR} or later`,
	);
}

/** Runs `work` on one connection of its own to the database `url` names, closed after; a failure to connect names its cause. */
export async function withConnection<T>(
	url: string,
	work: (client: Client) => Promise<T>,
): Promise<T> {
	const client = connection(url);
	client.on("error", () => {});
	try {
		await client.connect();
	} catch (error) {
		await client.end().catch(() => {});
		throw error instanceof Error
			? connectionRefused(targetOf(url), error)
			: error;
	}
	try {
		await requireVersion(client, url);
		return await work(client);
	} finally {
		await client.end().catch(() => {});
	}
}

const WAIT = "10s";

/** Runs `work` as one transaction that waits at most ten seconds for a lock, holding the database's migration lock, so two processes that change its schema run one after the other. */
export async function changing<T>(
	client: Client,
	work: () => Promise<T>,
): Promise<T> {
	await client.query("begin");
	try {
		await client.query(`set local lock_timeout = '${WAIT}'`);
		await client.query(
			"select pg_advisory_xact_lock(hashtextextended('slotform migrations', 0))",
		);
		const result = await work();
		await client.query("commit");
		return result;
	} catch (error) {
		await client.query("rollback").catch(() => {});
		throw error;
	}
}

export const isLockWait = (error: unknown): boolean =>
	error instanceof Error && "code" in error && error.code === "55P03";
