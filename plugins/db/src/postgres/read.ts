import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool, PoolClient, QueryConfig, QueryResult } from "pg";
import { readOnly, WRITES } from "../read-only.ts";
import type { PostgresClient } from "./client.ts";

const BEGIN = /^begin\b/;

type Statement = QueryConfig | string;

function single(statement: Statement): QueryConfig {
	const config =
		typeof statement === "string" ? { text: statement } : statement;
	return Object.assign({}, config, { queryMode: "extended" });
}

class ReadConnection {
	readonly #client: PoolClient;
	#begun = false;

	constructor(client: PoolClient) {
		this.#client = client;
	}

	async query(statement: Statement, params?: unknown[]): Promise<QueryResult> {
		const config = single(statement);
		if (!this.#begun && BEGIN.test(config.text)) {
			this.#begun = true;
			await this.#client.query(`${config.text} read only`);
			return this.#client.query("select 1");
		}
		if (this.#client.getTransactionStatus() === "I")
			throw new Error(
				"This transaction has ended: a query reads inside the transaction it opened.",
			);
		return this.#client.query(config, params);
	}

	release(error?: Error | boolean): void {
		this.#client.release(error);
	}
}

class ReadPool {
	readonly #pool: Pool;

	constructor(pool: Pool) {
		this.#pool = pool;
	}

	async query(statement: Statement, params?: unknown[]): Promise<QueryResult> {
		const client = await this.#pool.connect();
		let broken = false;
		try {
			await client.query("begin read only");
			const result = await client.query(single(statement), params);
			await client.query("commit");
			return result;
		} catch (error) {
			await client.query("rollback").catch(() => {
				broken = true;
			});
			throw error;
		} finally {
			client.release(broken);
		}
	}

	async connect(): Promise<ReadConnection> {
		return new ReadConnection(await this.#pool.connect());
	}
}

const reading = new WeakMap<object, unknown>();

/** `db` for a query: every statement runs in a read-only transaction of its own, and `transaction` opens a read-only one, so PostgreSQL itself refuses a write; the pool is not reachable from it. */
export function readingClient<TSchema extends Record<string, unknown>>(
	db: PostgresClient<TSchema>,
): NodePgDatabase<TSchema> {
	const held = reading.get(db);
	if (held) return held as NodePgDatabase<TSchema>;
	const schema = db._.fullSchema;
	const client = readOnly(
		drizzle({
			client: new ReadPool(db.$client) as unknown as Pool,
			schema,
		}),
		[...WRITES, "refreshMaterializedView"],
	);
	reading.set(db, client);
	return client;
}
