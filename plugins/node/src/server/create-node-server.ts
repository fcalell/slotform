import type { HttpServer } from "./http.ts";
import {
	createReleases,
	NodeStartError,
	type Release,
	type StartPhase,
} from "./lifecycle.ts";
import { isDev } from "./listeners.ts";
import { consoleLog, READY_LINE, type ServiceLogger } from "./log.ts";
import type { ServiceContext, ServiceSpec } from "./service.ts";
import type { NodeWorker } from "./worker.ts";

export interface BootTask {
	name: string;
	run(env: NodeJS.ProcessEnv): void | Promise<void>;
}

export interface NodeServerOptions {
	/** The listening part, which `serveHttp` makes. Left out, the server opens no port. */
	http?: HttpServer;
	worker: NodeWorker | null;
	boot?: readonly BootTask[];
	services?: ReadonlyArray<ServiceSpec | readonly ServiceSpec[]>;
	drainMs?: number;
	env: NodeJS.ProcessEnv;
	log?: ServiceLogger;
}

export interface NodeServer {
	start(): Promise<void>;
	stop(): Promise<void>;
}

const DEFAULT_DRAIN_MS = 10_000;

export function createNodeServer(options: NodeServerOptions): NodeServer {
	const {
		http,
		worker,
		boot = [],
		drainMs = DEFAULT_DRAIN_MS,
		env,
		log = consoleLog,
	} = options;
	const services = (options.services ?? []).flat();
	const twice = services.find(
		({ name }, at) => services.findIndex((s) => s.name === name) !== at,
	);
	if (twice)
		throw new Error(
			`Two services are named "${twice.name}"; name each service once.`,
		);
	const releases = createReleases((failure) =>
		log.error(`slotform node: release failed: ${String(failure)}`),
	);
	const stopping = new AbortController();
	const drainBounds: Array<() => number> = [];

	let started: Promise<void> | undefined;
	let stopped: Promise<void> | undefined;

	function drainBound(): number {
		return drainBounds.length === 0
			? drainMs
			: Math.max(...drainBounds.map((of) => of()));
	}

	async function teardown(drain: boolean): Promise<unknown[]> {
		stopping.abort();
		const bound = drain ? drainBound() : 0;
		const deadline = Date.now() + bound;
		await http?.close(bound);
		return releases.releaseAll(() => Math.max(0, deadline - Date.now()));
	}

	function listening(name: string, part: "http" | "ws"): HttpServer {
		if (http) return http;
		throw new Error(
			`the service "${name}" reads \`${part}\`, and this server opens no port: \`node({ listen: false })\``,
		);
	}

	function serviceContext(name: string): ServiceContext {
		return {
			log,
			get ws() {
				return listening(name, "ws").ws;
			},
			get http() {
				return listening(name, "http").http;
			},
			jobContext: worker ? () => worker.jobContext(env) : null,
			call: worker ? worker.callByName : null,
			exposed: worker ? worker.exposed : null,
			callAs: worker
				? (adapter, operation, input, call) =>
						worker.callAs(adapter, operation, input, { ...call, env })
				: null,
			mcp: worker
				? (request, identity) => worker.mcp(request, { env, identity })
				: null,
			signal: stopping.signal,
			drain: (bound) => {
				drainBounds.push(bound);
			},
			defer: (release: Release) => releases.defer(name, release),
		};
	}

	async function step<T>(
		phase: StartPhase,
		subject: string,
		run: () => T | Promise<T>,
	): Promise<T> {
		if (stopping.signal.aborted) {
			throw new NodeStartError(
				phase,
				subject,
				new Error("stopped while starting"),
			);
		}
		try {
			return await run();
		} catch (error) {
			throw new NodeStartError(phase, subject, error);
		}
	}

	async function bringUp(): Promise<void> {
		await step("environment", "env", () => worker?.checkEnv(env));
		await http?.open({ step, defer: releases.defer });
		if (!isDev(env)) {
			for (const task of boot) {
				await step("prerequisite", task.name, () => task.run(env));
			}
		}
		for (const service of services) {
			await step("service", service.name, () =>
				service.start(serviceContext(service.name)),
			);
			log.info(`service ${service.name}: started`);
		}
		for (const service of services) {
			const ready = service.ready;
			if (!ready) continue;
			await step("service", `${service.name} ready`, () =>
				ready(serviceContext(service.name)),
			);
			log.info(`service ${service.name}: ready`);
		}
		if (stopping.signal.aborted) {
			throw new NodeStartError(
				"service",
				"start",
				new Error("stopped while starting"),
			);
		}
		if (http) http.admit();
		else log.info(READY_LINE);
	}

	function start(): Promise<void> {
		started ??= bringUp().catch(async (error: unknown) => {
			const failures = await teardown(false);
			for (const failure of failures) {
				log.error(`slotform node: release failed: ${String(failure)}`);
			}
			throw error;
		});
		return started;
	}

	function stop(): Promise<void> {
		stopped ??= (async () => {
			const failures = await teardown(true);
			if (started) await started.catch(() => undefined);
			if (failures.length > 0) {
				throw new AggregateError(failures, "slotform node: stop failed");
			}
		})();
		return stopped;
	}

	return { start, stop };
}
