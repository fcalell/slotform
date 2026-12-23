/** Why a PostgreSQL database is not usable: the server does not answer, it refuses the role, the certificate or one more connection, the database is missing, the server is older than PostgreSQL 16, or every connection of this process's pool stayed in use; or its schema has no migration applied, lacks some, followed another history, or cannot be read. */
export type RefusedReason =
	| "unreachable"
	| "certificate"
	| "credentials"
	| "connections"
	| "pool"
	| "database"
	| "version"
	| "schema-missing"
	| "schema-incomplete"
	| "schema-different"
	| "schema-unreadable";

/** A PostgreSQL database that cannot serve the app; the message names the actual cause and never the URL. */
export class DatabaseRefused extends Error {
	readonly reason: RefusedReason;
	constructor(reason: RefusedReason, message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = "DatabaseRefused";
		this.reason = reason;
	}
}

const BY_CODE: Record<string, RefusedReason> = {
	"28P01": "credentials",
	"28000": "credentials",
	"3D000": "database",
	"42501": "credentials",
	"53300": "connections",
	"57P03": "unreachable",
	ECONNREFUSED: "unreachable",
	ECONNRESET: "unreachable",
	EACCES: "unreachable",
	EAI_AGAIN: "unreachable",
	EHOSTUNREACH: "unreachable",
	ENETUNREACH: "unreachable",
	ENOENT: "unreachable",
	ENOTFOUND: "unreachable",
	ETIMEDOUT: "unreachable",
};

const CERTIFICATE =
	/^(?:CERT_|ERR_TLS_|ERR_SSL_|SELF_SIGNED_|DEPTH_ZERO_|UNABLE_TO_)/;

const NO_ANSWER =
	/^(?:timeout expired|Connection terminated|timeout exceeded when trying to connect)/;

const SAYS: Partial<Record<RefusedReason, string>> = {
	unreachable: "the PostgreSQL server does not answer",
	certificate: "the server's certificate is refused",
	credentials: "the server refuses the role",
	connections: "the server has no connection left",
	database: "the database does not exist",
};

const codeOf = (error: Error): string =>
	"code" in error && typeof error.code === "string" ? error.code : "";

/** The cause of a failed connection to `target`, as a `DatabaseRefused`; any other error as it is. */
export function connectionRefused(target: string, error: Error): Error {
	if (error instanceof DatabaseRefused) return error;
	const code = codeOf(error);
	const { message } = error;
	const reason =
		BY_CODE[code] ??
		(CERTIFICATE.test(code)
			? "certificate"
			: NO_ANSWER.test(message)
				? "unreachable"
				: undefined);
	if (reason === undefined) return error;
	const detail = [message, code].filter((part) => part !== "");
	return new DatabaseRefused(
		reason,
		`${target}: ${SAYS[reason]} (${[...new Set(detail)].join(", ")})`,
		{ cause: error },
	);
}
