import type { Register } from "@slotform/api/procedure";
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
}

export type ServiceStop = () => void | Promise<void>;

export interface ServiceSpec {
	name: string;
	start(
		ctx: ServiceContext,
	): undefined | ServiceStop | Promise<undefined | ServiceStop>;
	ready?(
		ctx: ServiceContext,
	): undefined | ServiceStop | Promise<undefined | ServiceStop>;
}

export function defineService(spec: ServiceSpec): ServiceSpec {
	return spec;
}
