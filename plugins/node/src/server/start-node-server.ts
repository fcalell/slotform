import { registerHooks } from "node:module";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
	createNodeServer,
	type NodeServer,
	type NodeServerOptions,
} from "./create-node-server.ts";
import { NodeStartError } from "./lifecycle.ts";
import { isDev } from "./listeners.ts";
import type { ServiceSpec } from "./service.ts";
import type { NodeWorker } from "./worker.ts";

export interface NodeServerBootOptions
	extends Omit<NodeServerOptions, "worker" | "services" | "staticRoot"> {
	workerModule?: URL | null;
	operationsModule?: URL | null;
	servicesModule?: URL | null;
	modules?: {
		worker: (() => Promise<{ default: NodeWorker }>) | null;
		services: (() => Promise<{ services: ServiceSpec[] }>) | null;
	};
	services?: NodeServerOptions["services"];
	staticRoot?: string | null;
	staticDir?: URL | null;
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

async function loadModules(
	options: Pick<
		NodeServerBootOptions,
		"workerModule" | "operationsModule" | "servicesModule" | "modules"
	>,
): Promise<{ worker: NodeWorker | null; services: ServiceSpec[] }> {
	const { workerModule, operationsModule, servicesModule, modules } = options;
	if (modules)
		return {
			worker: (await modules.worker?.())?.default ?? null,
			services: (await modules.services?.())?.services ?? [],
		};
	if (operationsModule) {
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
	const worker = workerModule
		? ((await import(workerModule.href)) as { default: NodeWorker }).default
		: null;
	const services = servicesModule
		? ((await import(servicesModule.href)) as { services: ServiceSpec[] })
				.services
		: [];
	return { worker, services };
}

async function prepareNodeServer(
	options: NodeServerBootOptions,
): Promise<NodeServer> {
	const {
		workerModule,
		operationsModule,
		servicesModule,
		modules,
		staticDir,
		staticRoot,
		services,
		...rest
	} = options;
	let listen: { port: number; host?: string };
	try {
		listen = listenOf(rest, rest.env);
	} catch (error) {
		throw new NodeStartError("environment", "PORT", error);
	}
	let found: Awaited<ReturnType<typeof loadModules>>;
	try {
		found = await loadModules({
			workerModule,
			operationsModule,
			servicesModule,
			modules,
		});
	} catch (error) {
		throw new NodeStartError("load", "modules", error);
	}
	return createNodeServer({
		...rest,
		...listen,
		staticRoot: staticDir
			? relative(process.cwd(), fileURLToPath(staticDir)) || "."
			: (staticRoot ?? null),
		worker: found.worker,
		services: [...(services ?? []), found.services],
	});
}

/** Starts a Node server in this process: validates the environment, binds every listener with admission closed, runs the boot prerequisites, starts the services, then admits work. A failure releases what was acquired and rejects with a `NodeStartError`; the caller owns the process. */
export async function startNodeServer(
	options: NodeServerBootOptions,
): Promise<NodeServer> {
	const server = await prepareNodeServer(options);
	await server.start();
	return server;
}

async function requireGeneration(root: string): Promise<void> {
	const { completedGeneration, generationSettled } = await import(
		"@slotform/cli/outputs"
	);
	await generationSettled(root);
	completedGeneration(root);
}

/** Runs a Node server as the process: starts it, stops it once on SIGINT or SIGTERM (also during start), and exits with the outcome. */
export async function runNodeServer(
	options: NodeServerBootOptions,
): Promise<void> {
	const log = options.log ?? console;
	let server: NodeServer;
	try {
		if (options.staticDir !== undefined && isDev(options.env))
			throw new Error(
				"SLOTFORM_DEV is set: it marks local dev, which a built server never is. Unset it.",
			);
		if (isDev(options.env)) await requireGeneration(process.cwd());
		server = await prepareNodeServer(options);
	} catch (error) {
		log.error(`slotform node: failed to start: ${messageOf(error)}`);
		process.exit(1);
	}
	let signalled = false;
	const shutdown = () => {
		if (signalled) return;
		signalled = true;
		server.stop().then(
			() => process.exit(0),
			(error: unknown) => {
				log.error(`slotform node: shutdown failed: ${messageOf(error)}`);
				process.exit(1);
			},
		);
	};
	process.once("SIGINT", shutdown);
	process.once("SIGTERM", shutdown);
	try {
		await server.start();
	} catch (error) {
		if (signalled) return;
		log.error(`slotform node: failed to start: ${messageOf(error)}`);
		process.exit(1);
	}
}

function messageOf(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
