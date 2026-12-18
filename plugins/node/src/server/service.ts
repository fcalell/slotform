import type { Register } from "@slotform/api/procedure";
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

export interface ServiceContext {
	log: ServiceLogger;
	ws: WsHub;
	http: ServiceHttp;
	jobContext: Register extends { jobContext: infer TContext }
		? () => Promise<TContext>
		: (() => ReturnType<NodeWorker["jobContext"]>) | null;
	/** Runs an operation by its dotted name as the caller in `context`, through the same policy a request gets (`jobContext()` for the job's own authority); null without a worker. */
	call: NodeWorker["callByName"] | null;
	/** Aborts when the server stops, including a stop that interrupts this service's own start. */
	signal: AbortSignal;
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
