import {
	constants,
	DatabaseSync,
	type SQLInputValue,
	type StatementSync,
} from "node:sqlite";

const BUSY_TIMEOUT_MS = 5000;

const CODES = [
	"OK",
	"ERROR",
	"INTERNAL",
	"PERM",
	"ABORT",
	"BUSY",
	"LOCKED",
	"NOMEM",
	"READONLY",
	"INTERRUPT",
	"IOERR",
	"CORRUPT",
	"NOTFOUND",
	"FULL",
	"CANTOPEN",
	"PROTOCOL",
	"EMPTY",
	"SCHEMA",
	"TOOBIG",
	"CONSTRAINT",
	"MISMATCH",
	"MISUSE",
	"NOLFS",
	"AUTH",
	"FORMAT",
	"RANGE",
	"NOTADB",
];

const REASONS: Record<string, readonly string[]> = {
	BUSY: ["RECOVERY", "SNAPSHOT", "TIMEOUT"],
	CONSTRAINT: [
		"CHECK",
		"COMMITHOOK",
		"FOREIGNKEY",
		"FUNCTION",
		"NOTNULL",
		"PRIMARYKEY",
		"TRIGGER",
		"UNIQUE",
		"VTAB",
		"ROWID",
		"PINNED",
		"DATATYPE",
	],
};

function codeOf(errcode: number): string {
	const kind = CODES[errcode & 0xff] ?? "ERROR";
	const reason = REASONS[kind]?.[(errcode >> 8) - 1];
	return reason ? `SQLITE_${kind}_${reason}` : `SQLITE_${kind}`;
}

function named<T>(run: () => T): T {
	try {
		return run();
	} catch (error) {
		if (
			error instanceof Error &&
			"errcode" in error &&
			typeof error.errcode === "number"
		)
			throw Object.assign(error, { code: codeOf(error.errcode) });
		throw error;
	}
}

function cell(value: unknown): unknown {
	return value instanceof Uint8Array
		? Buffer.from(value.buffer, value.byteOffset, value.byteLength)
		: value;
}

function record(row: object): object {
	const read: Record<string, unknown> = { ...row };
	for (const name in read) read[name] = cell(read[name]);
	return read;
}

const isThenable = (value: unknown): boolean =>
	typeof value === "object" &&
	value !== null &&
	"then" in value &&
	typeof value.then === "function";

const list = (row: unknown): unknown[] => (row as unknown[]).map(cell);

/** What a write to a SQLite file answers: the rows it changed, and the id of the last one inserted. */
export interface SqliteRun {
	changes: number;
	lastInsertRowid: number | bigint;
}

interface Rows<T> {
	all(...params: SQLInputValue[]): T[];
	get(...params: SQLInputValue[]): T | undefined;
}

export interface Statement<T> extends Rows<T> {
	run(...params: SQLInputValue[]): SqliteRun;
	raw(): Rows<unknown[]>;
}

function rows<T>(
	statement: StatementSync,
	arrays: boolean,
	read: (row: object) => unknown,
	execute: typeof named,
): Rows<T> {
	return {
		all(...params) {
			statement.setReturnArrays(arrays);
			return execute(() => statement.all(...params)).map(read) as T[];
		},
		get(...params) {
			statement.setReturnArrays(arrays);
			const row = execute(() => statement.get(...params));
			return row === undefined ? undefined : (read(row) as T);
		},
	};
}

type Behavior = "deferred" | "immediate" | "exclusive";

type Transaction<A extends unknown[], R> = ((...args: A) => R) &
	Record<Behavior, (...args: A) => R>;

const SAVEPOINT = '"slotform"';

const READ_ACTIONS = new Set([
	constants.SQLITE_SELECT,
	constants.SQLITE_READ,
	constants.SQLITE_FUNCTION,
	constants.SQLITE_RECURSIVE,
]);

const authorize = (
	action: number,
	name: string | null,
	value: string | null,
) =>
	READ_ACTIONS.has(action) ||
	(action === constants.SQLITE_PRAGMA &&
		name === "data_version" &&
		value === null)
		? constants.SQLITE_OK
		: constants.SQLITE_DENY;

/** One connection to a SQLite file over Node's own SQLite, with the calls Drizzle's session makes: a statement's `raw()` reads rows as arrays, a blob is a `Buffer`, an error's `code` is SQLite's own name for it (`SQLITE_CONSTRAINT_UNIQUE`), and a transaction inside another is a savepoint. Foreign keys are enforced, and a write waits five seconds for another's lock. */
export class SqliteConnection {
	readonly #db: DatabaseSync;

	constructor(file: string, options: { readOnly?: boolean } = {}) {
		this.#db = named(
			() => new DatabaseSync(file, { ...options, timeout: BUSY_TIMEOUT_MS }),
		);
	}

	get inTransaction(): boolean {
		return this.#db.isTransaction;
	}

	exec(sql: string): void {
		named(() => this.#db.exec(sql));
	}

	prepare<T>(sql: string): Statement<T> {
		return this.#statement(sql, named);
	}

	readonly reader = {
		prepare: <T>(sql: string): Statement<T> =>
			this.#statement(sql, (run) => {
				this.#db.setAuthorizer(authorize);
				try {
					return named(run);
				} finally {
					this.#db.setAuthorizer(null);
				}
			}),
	};

	#statement<T>(sql: string, execute: typeof named): Statement<T> {
		const statement = execute(() => this.#db.prepare(sql));
		return {
			...rows<T>(statement, false, record, execute),
			run: (...params) => execute(() => statement.run(...params)) as SqliteRun,
			raw: () => rows<unknown[]>(statement, true, list, execute),
		};
	}

	transaction<A extends unknown[], R>(
		work: (...args: A) => R,
	): Transaction<A, R> {
		const as =
			(behavior: Behavior) =>
			(...args: A): R =>
				this.#within(behavior, () => work(...args));
		return Object.assign(as("deferred"), {
			deferred: as("deferred"),
			immediate: as("immediate"),
			exclusive: as("exclusive"),
		});
	}

	#within<R>(behavior: Behavior, work: () => R): R {
		const nested = this.inTransaction;
		this.exec(nested ? `SAVEPOINT ${SAVEPOINT}` : `BEGIN ${behavior}`);
		try {
			const result = work();
			if (isThenable(result))
				throw new TypeError(
					"A SQLite transaction is synchronous: its function cannot return a promise, or a query it did not run.",
				);
			this.exec(nested ? `RELEASE ${SAVEPOINT}` : "COMMIT");
			return result;
		} catch (error) {
			if (this.inTransaction)
				this.exec(
					nested
						? `ROLLBACK TO ${SAVEPOINT}; RELEASE ${SAVEPOINT}`
						: "ROLLBACK",
				);
			throw error;
		}
	}

	close(): void {
		if (this.#db.isOpen) this.#db.close();
	}
}
