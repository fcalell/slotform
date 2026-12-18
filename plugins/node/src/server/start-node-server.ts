import { registerHooks } from "node:module";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
	createNodeServer,
	type NodeServer,
	type NodeServerOptions,
} from "./create-node-server.ts";
import { isDev } from "./listeners.ts";
import type { ServiceSpec } from "./service.ts";
import type { NodeWorker } from "./worker.ts";

export interface NodeServerBootOptions
	extends Omit<NodeServerOptions, "worker" | "services" | "staticRoot"> {
	workerModule?: URL | null;
	operationsModule?: URL | null;
	servicesModule?: URL | null;
	modules?: { worker: NodeWorker | null; services: ServiceSpec[] };
	services?: NodeServerOptions["services"];
	staticRoot?: string | null;
	staticDir?: URL | null;
	boot?: Array<(env: NodeJS.ProcessEnv) => void | Promise<void>>;
}

/** Where the server listens: the configured port and host, which the `PORT` and `HOST` env vars override when the process runs in production (a container or a process manager sets them, no rebuild). */
export function listenOf(
	configured: { port: number; host?: string },
	env: NodeJS.ProcessEnv,
): { port: number; host?: string } {
	if (isDev(env)) return configured;
	let { port, host } = configured;
	const given = env.PORT?.trim();
	if (given) {
		port = Number(given);
		if (!Number.isInteger(port) || port < 0 || port > 65535) {
			throw new Error(`PORT is not a port number: ${JSON.stringify(given)}`);
		}
	}
	const bind = env.HOST?.trim();
	if (bind) host = bind;
	return { port, host };
}

export async function startNodeServer(
	options: NodeServerBootOptions,
): Promise<NodeServer> {
	const {
		workerModule,
		operationsModule,
		servicesModule,
		modules,
		staticDir,
		staticRoot,
		boot,
		...rest
	} = options;
	try {
		if (!isDev(rest.env)) for (const task of boot ?? []) await task(rest.env);
		if (operationsModule && !modules) {
			const href = operationsModule.href;
			registerHooks({
				resolve(specifier, context, nextResolve) {
					if (specifier === "virtual:slotform-operations") {
						return nextResolve(href, context);
					}
					return nextResolve(specifier, context);
				},
			});
		}
		const worker =
			modules?.worker ??
			(workerModule
				? ((await import(workerModule.href)) as { default: NodeWorker }).default
				: null);
		const consumerServices =
			modules?.services ??
			(servicesModule
				? ((await import(servicesModule.href)) as { services: ServiceSpec[] })
						.services
				: []);
		const server = createNodeServer({
			...rest,
			...listenOf(rest, rest.env),
			staticRoot: staticDir
				? relative(process.cwd(), fileURLToPath(staticDir)) || "."
				: (staticRoot ?? null),
			worker,
			services: [...(options.services ?? []), consumerServices],
		});
		await server.start();
		return server;
	} catch (error) {
		(rest.log ?? console).error(
			`slotform node: failed to boot: ${String(error)}`,
		);
		process.exit(1);
	}
}
