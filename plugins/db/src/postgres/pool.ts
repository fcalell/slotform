import { Pool, type PoolClient } from "pg";
import { connectionRefused, DatabaseRefused } from "./refused.ts";
import { connectionConfig, targetOf } from "./url.ts";

/** The bounds of one pool: how many connections it opens at most (10), how long a caller waits for one (5000), and how long one statement may run (30000), both in milliseconds. */
export interface PoolBounds {
	max?: number;
	connectionTimeout?: number;
	statementTimeout?: number;
}

const DEFAULTS: Required<PoolBounds> = {
	max: 10,
	connectionTimeout: 5000,
	statementTimeout: 30_000,
};

const NO_CONNECTION_FREE = "timeout exceeded when trying to connect";

type Connected = Parameters<Pool["connect"]>[0];

export class DatabasePool extends Pool {
	readonly bounds: Required<PoolBounds>;
	readonly #target: string;
	readonly #open = new Set<PoolClient>();

	constructor(url: string, bounds: PoolBounds) {
		const settled = { ...DEFAULTS, ...bounds };
		super({
			...connectionConfig(url),
			max: settled.max,
			connectionTimeoutMillis: settled.connectionTimeout,
			statement_timeout: settled.statementTimeout,
			keepAlive: true,
			allowExitOnIdle: true,
		});
		Object.defineProperty(this.options, "connectionString", {
			enumerable: false,
		});
		this.bounds = settled;
		this.#target = targetOf(url);
		this.on("error", () => {});
		this.on("connect", (client) => {
			this.#open.add(client);
			client.on("error", () => {});
		});
		this.on("remove", (client) => this.#open.delete(client));
	}

	override connect(): Promise<PoolClient>;
	override connect(callback: Connected): void;
	override connect(callback?: Connected): Promise<PoolClient> | undefined {
		if (callback === undefined) return this.#acquire();
		super.connect((error, client, done) =>
			callback(error && this.#refused(error), client, done),
		);
		return undefined;
	}

	/** Ends the pool: the callers waiting for a connection and the work in progress have `within` milliseconds to end, then every connection is cut. */
	async close(within: number): Promise<void> {
		const deadline = Date.now() + within;
		if (this.waitingCount > 0) await this.#served(within);
		const ended = this.end();
		const timer = setTimeout(
			() => {
				for (const client of this.#open)
					(client as PoolClient & { end(): Promise<void> })
						.end()
						.catch(() => {});
			},
			Math.max(0, deadline - Date.now()),
		);
		try {
			await ended;
		} finally {
			clearTimeout(timer);
		}
	}

	#served(within: number): Promise<void> {
		return new Promise((resolve) => {
			const settle = () => {
				clearTimeout(timer);
				this.off("acquire", served);
				resolve();
			};
			const served = () => {
				if (this.waitingCount === 0) settle();
			};
			const timer = setTimeout(settle, within);
			this.on("acquire", served);
		});
	}

	async #acquire(): Promise<PoolClient> {
		const client = await super.connect().catch((error: Error) => {
			throw this.#refused(error);
		});
		const release = client.release.bind(client);
		let held = true;
		const settle = (error?: Error | boolean) => {
			if (!held) return;
			held = false;
			client.off("end", lost);
			release(error);
		};
		const lost = () => settle(true);
		client.once("end", lost);
		client.release = settle;
		return client;
	}

	#refused(error: Error): Error {
		if (error.message !== NO_CONNECTION_FREE)
			return connectionRefused(this.#target, error);
		const { max, connectionTimeout } = this.bounds;
		return new DatabaseRefused(
			"pool",
			`${this.#target}: every connection of this process's pool (${max}) stayed in use for ${connectionTimeout} ms`,
			{ cause: error },
		);
	}
}
