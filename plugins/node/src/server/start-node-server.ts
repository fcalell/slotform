import { Console } from "node:console";
import { registerHooks } from "node:module";
import {
	createNodeServer,
	type NodeServer,
	type NodeServerOptions,
} from "./create-node-server.ts";
import type { HttpEntry } from "./http.ts";
import { NodeStartError } from "./lifecycle.ts";
import { isDev } from "./listeners.ts";
import { consoleLog } from "./log.ts";
import type { ServiceSpec } from "./service.ts";
import type { NodeWorker } from "./worker.ts";

export interface NodeServerBootOptions
	extends Omit<NodeServerOptions, "http" | "worker" | "services"> {
	/** Where the server listens: `serveHttp({ port })`. Left out, it opens no port. */
	http?: HttpEntry;
	workerModule?: URL | null;
	operationsModule?: URL | null;
	servicesModule?: URL | null;
	modules?: {
		worker: (() => Promise<{ default: NodeWorker }>) | null;
		services: (() => Promise<{ services: ServiceSpec[] }>) | null;
	};
	services?: NodeServerOptions["services"];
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
		http,
		workerModule,
		operationsModule,
		servicesModule,
		modules,
		services,
		log = consoleLog,
		...rest
	} = options;
	const listen = http?.(rest.env);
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
		log,
		http: listen?.({ worker: found.worker, log }),
		worker: found.worker,
		services: [...(services ?? []), found.services],
	});
}

/** Starts a Node server in this process: validates the environment, binds every listener it has with admission closed, runs the boot prerequisites, starts the services, then admits work. A failure releases what was acquired and rejects with a `NodeStartError`; the caller owns the process. */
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

/** Runs a Node server as the process: starts it, stops it once on SIGINT or SIGTERM (also during start) or when nothing is left to keep the process alive, and exits with the outcome. A server that opens no port leaves standard output to the app: `console` writes to standard error. */
export async function runNodeServer(
	options: NodeServerBootOptions,
): Promise<void> {
	if (!options.http) globalThis.console = new Console(process.stderr);
	const log = options.log ?? consoleLog;
	let server: NodeServer;
	try {
		if (options.modules && isDev(options.env))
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
	process.once("beforeExit", shutdown);
}

function messageOf(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
