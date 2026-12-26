import type { Adapter, Outcome } from "@slotform/api/operation";
import type { Register } from "@slotform/api/procedure";
import type { AdapterCall, Identity } from "@slotform/api/runtime";
import type { Release } from "./lifecycle.ts";
import type { ServiceLogger } from "./log.ts";
import type { NodeWorker } from "./worker.ts";
import type { ConnectionSession, WsHub } from "./ws-hub.ts";

export interface ServiceHttp {
	port: number;
	mount(
		prefix: string,
		handler: (request: Request) => Response | Promise<Response>,
	): void;
	session(request: Request): Promise<ConnectionSession | null>;
}

type CallAs = (
	adapter: Adapter,
	name: string,
	input: unknown,
	call: AdapterCall,
) => Promise<Outcome>;

type ServeMcp = (request: Request, identity: Identity) => Promise<Response>;

export interface ServiceContext {
	log: ServiceLogger;
	/** The server's sockets. Reading it throws on a server that opens no port. */
	ws: WsHub;
	/** The server's routes. Reading it throws on a server that opens no port. */
	http: ServiceHttp;
	jobContext: Register extends { jobContext: infer TContext }
		? () => Promise<TContext>
		: (() => ReturnType<NodeWorker["jobContext"]>) | null;
	/** Runs an operation by its dotted name as the caller in `context`, through the same policy a request gets (`jobContext()` for the job's own authority); null without a worker. */
	call: Register extends { jobContext: unknown }
		? NodeWorker["callByName"]
		: NodeWorker["callByName"] | null;
	/** Every operation exposed to an adapter, as `worker.exposed` answers; null without a worker. */
	exposed: Register extends { jobContext: unknown }
		? NodeWorker["exposed"]
		: NodeWorker["exposed"] | null;
	/** Runs an operation as a call through an adapter, for a caller this service established on an entry of its own, such as standard input, as `worker.callAs` does; null without a worker. */
	callAs: Register extends { jobContext: unknown } ? CallAs : CallAs | null;
	/** Serves one MCP request to a caller this service established on a listener of its own, such as an agent's socket, as `worker.mcp` does; null without a worker. */
	mcp: Register extends { jobContext: unknown } ? ServeMcp : ServeMcp | null;
	/** Aborts when the server stops, including a stop that interrupts this service's own start. */
	signal: AbortSignal;
	/** Sets the stop's drain bound in milliseconds, read when the stop begins: running requests get up to it, and every release runs within what is left of it. The longest bound any service sets replaces `bounds.drain`. */
	drain(bound: () => number): void;
	/** Hands a resource to the server the moment it is acquired: it is released once, in reverse order, when the server stops or a later start step fails. */
	defer(release: Release): void;
}

export interface ServiceSpec {
	name: string;
	start(ctx: ServiceContext): void | Promise<void>;
	ready?(ctx: ServiceContext): void | Promise<void>;
}

/** A background service of the Node server: `start` runs before the server admits a request, `ready` once every service has started, and every resource it acquires is handed to `ctx.defer` as soon as it exists. */
export function defineService(spec: ServiceSpec): ServiceSpec {
	return spec;
}
