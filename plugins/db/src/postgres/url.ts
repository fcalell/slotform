import { Client, type ClientConfig } from "pg";

const PROTOCOLS = new Set(["postgres:", "postgresql:", "socket:"]);

const SHAPE =
	"a PostgreSQL URL reads postgres://role@host/database, or postgres://role@/database?host=/run/postgresql for a Unix socket";

const CONNECT_MS = 5000;

const HOST = "unnamed";

function withoutHost(url: string): URL | null {
	const named = url.replace("@/", `@${HOST}/`);
	if (!URL.canParse(named)) return null;
	const read = new URL(named);
	if (read.hostname !== HOST) return null;
	const { username, password } = read;
	read.username = "";
	read.password = "";
	read.hostname = "";
	read.searchParams.set("user", decodeURIComponent(username));
	if (password) read.searchParams.set("password", decodeURIComponent(password));
	return read;
}

function parsed(url: string): URL {
	const read = URL.canParse(url) ? new URL(url) : withoutHost(url);
	if (read === null || !PROTOCOLS.has(read.protocol))
		throw new Error(`The database URL cannot be read: ${SHAPE}.`);
	return read;
}

/** What `url` connects with, checked: an unreadable URL is refused without repeating it. */
export function connectionConfig(url: string): ClientConfig {
	return { connectionString: parsed(url).href };
}

export function databaseUrl(
	urlVar: string,
	env: Readonly<Record<string, unknown>>,
): string {
	const url = env[urlVar];
	if (typeof url !== "string" || url === "")
		throw new Error(`Missing env var: ${urlVar} (${SHAPE})`);
	try {
		parsed(url);
	} catch {
		throw new Error(`${urlVar} is not a PostgreSQL URL: ${SHAPE}.`);
	}
	return url;
}

export function connection(url: string): Client {
	return new Client({
		...connectionConfig(url),
		connectionTimeoutMillis: CONNECT_MS,
	});
}

/** A database named for a person: its name, role and server, never a credential. */
export function targetOf(url: string): string {
	const { database, user, host } = connection(url);
	return `the PostgreSQL database "${database ?? user}" at ${host} as "${user}"`;
}

/** `url` with another database of the same server and role. */
export function onDatabase(url: string, database: string): string {
	const next = parsed(url);
	if (next.protocol === "socket:") next.searchParams.set("db", database);
	else next.pathname = `/${encodeURIComponent(database)}`;
	return next.href;
}
