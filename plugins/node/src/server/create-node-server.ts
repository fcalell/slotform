import { AsyncLocalStorage } from "node:async_hooks";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { serve, upgradeWebSocket } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { AUTHORITY_LOST_CHANNEL } from "@slotform/api/wire";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { WebSocketServer } from "ws";
import { z } from "zod";
import type { NodeListenerOptions } from "../types.ts";
import {
	createAdmission,
	createReleases,
	NodeStartError,
	type Release,
} from "./lifecycle.ts";
import {
	boundHost,
	isDev,
	listenerAdmits,
	listenerEnv,
	mainAdmits,
	originOf,
} from "./listeners.ts";
import { READY_LINE, type ServiceLogger } from "./log.ts";
import type { ServiceContext, ServiceSpec } from "./service.ts";
import type { NodeWorker } from "./worker.ts";
import { authorizeUpgrade, hasAuth, mountSession } from "./ws-guard.ts";
import {
	type ConnectionSession,
	createWsHub,
	type HubCaller,
} from "./ws-hub.ts";

export interface BootTask {
	name: string;
	run(env: NodeJS.ProcessEnv): void | Promise<void>;
}

export interface NodeServerOptions {
	port: number;
	host?: string;
	origins?: string[];
	listeners?: Record<string, NodeListenerOptions>;
	maxBody?: number;
	streamed?: readonly string[];
	maxFrame?: number;
	drainMs?: number;
	worker: NodeWorker | null;
	workerPaths?: string[];
	staticRoot: string | null;
	clientHeaders?: Record<string, string>;
	boot?: readonly BootTask[];
	services?: ReadonlyArray<ServiceSpec | readonly ServiceSpec[]>;
	env: NodeJS.ProcessEnv;
	log?: ServiceLogger;
}

export interface NodeServer {
	start(): Promise<void>;
	stop(): Promise<void>;
}

const DEFAULT_DRAIN_MS = 10_000;

const consoleLog: ServiceLogger = {
	info: (message) => console.log(message),
	error: (message) => console.error(message),
};

interface ListenerBinding {
	name: string | null;
	bound: string | null;
	originVar: string | null;
}

const authorityLossSchema = z.discriminatedUnion("kind", [
	z.object({
		kind: z.literal("session"),
		sessionId: z.string(),
		userId: z.string(),
	}),
	z.object({
		kind: z.literal("grant"),
		grantRevision: z.string(),
		userId: z.string(),
	}),
	z.object({
		kind: z.literal("membership"),
		userId: z.string(),
		organizationId: z.string(),
	}),
	z.object({ kind: z.literal("account"), userId: z.string() }),
]);

type Bindings = Record<string | symbol, unknown> & {
	listener: ListenerBinding;
};

export function createNodeServer(options: NodeServerOptions): NodeServer {
	const {
		port,
		host,
		origins,
		listeners = {},
		worker,
		workerPaths = [],
		staticRoot,
		clientHeaders = {},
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
	const { hub, connectionHandlers, startSweep } = createWsHub(log);
	const wss = new WebSocketServer({
		noServer: true,
		...(options.maxFrame !== undefined && { maxPayload: options.maxFrame }),
	});
	const admission = createAdmission();
	const releases = createReleases((failure) =>
		log.error(`slotform node: release failed: ${String(failure)}`),
	);
	const stopping = new AbortController();
	const drainBounds: Array<() => number> = [];

	const app = new Hono<{
		Bindings: Bindings;
		Variables: {
			wsCaller: HubCaller;
			workerEnv: unknown;
			listenerOrigin: string | null;
		};
	}>();

	app.use("*", async (c, next) => {
		const leave = admission.enter();
		if (leave === null) {
			c.header("Retry-After", "1");
			return c.text("Service Unavailable", 503);
		}
		try {
			await next();
		} finally {
			leave();
		}
	});

	const listenerEnvs = new Map<string, { origin: string; env: unknown }>();
	function envOn(name: string, origin: string): unknown {
		const cached = listenerEnvs.get(name);
		if (cached?.origin === origin) return cached.env;
		const fresh = listenerEnv(env, name, origin);
		listenerEnvs.set(name, { origin, env: fresh });
		return fresh;
	}

	app.use("*", async (c, next) => {
		const listener = c.env.listener;
		const incoming = c.env.incoming as
			| { headers: Record<string, string | string[] | undefined> }
			| undefined;
		const header = incoming?.headers.host;
		const hostHeader = typeof header === "string" ? header : undefined;
		if (listener.name === null || listener.originVar === null) {
			const admitted = mainAdmits({
				host: hostHeader,
				origins,
				bound: listener.bound,
				dev: isDev(env),
			});
			if (!admitted) return c.text("Misdirected Request", 421);
			c.set("workerEnv", env);
			c.set("listenerOrigin", null);
			return next();
		}
		const origin = originOf(env[listener.originVar]);
		if (origin === null || !listenerAdmits(hostHeader, origin)) {
			return c.text("Misdirected Request", 421);
		}
		c.set("workerEnv", envOn(listener.name, origin));
		c.set("listenerOrigin", origin);
		return next();
	});

	if (options.maxBody !== undefined) {
		const streamed = new Set(options.streamed);
		const bounded = bodyLimit({ maxSize: options.maxBody });
		app.use("*", (c, next) =>
			streamed.has(c.req.path) ? next() : bounded(c, next),
		);
	}

	type MountHandler = (request: Request) => Response | Promise<Response>;
	const mounts = new Map<string, MountHandler>();
	function mount(prefix: string, handler: MountHandler): void {
		if (!prefix.startsWith("/") || prefix === "/" || prefix.endsWith("/")) {
			throw new Error(`invalid mount prefix "${prefix}"`);
		}
		if (mounts.has(prefix)) {
			throw new Error(`mount prefix "${prefix}" already registered`);
		}
		mounts.set(prefix, handler);
	}
	function matchMount(path: string): MountHandler | undefined {
		let best: string | undefined;
		for (const prefix of mounts.keys()) {
			if (path !== prefix && !path.startsWith(`${prefix}/`)) continue;
			if (best === undefined || prefix.length > best.length) best = prefix;
		}
		return best === undefined ? undefined : mounts.get(best);
	}

	const mountListener = new AsyncLocalStorage<{
		env: unknown;
		origin: string | null;
	}>();
	const session = (request: Request): Promise<ConnectionSession | null> => {
		if (!hasAuth(workerPaths)) return Promise.resolve(null);
		const listener = mountListener.getStore();
		return mountSession({
			worker,
			env: listener?.env ?? env,
			listenerOrigin: listener?.origin ?? null,
			request,
		});
	};

	app.get(
		"/ws",
		async (c, next) => {
			if (c.req.header("upgrade")?.toLowerCase() !== "websocket") {
				return next();
			}
			const decision = await authorizeUpgrade({
				worker,
				env: c.get("workerEnv"),
				listenerOrigin: c.get("listenerOrigin"),
				authConfigured: hasAuth(workerPaths),
				request: c.req.raw,
			});
			if (!decision.allow) {
				log.error(`ws: refused upgrade (${decision.reason})`);
				return c.text("Forbidden", 403);
			}
			c.set("wsCaller", decision.caller);
			return next();
		},
		upgradeWebSocket((c) => connectionHandlers(c.get("wsCaller"))),
	);

	app.use("*", async (c, next) => {
		const handler = matchMount(c.req.path);
		if (handler) {
			return mountListener.run(
				{ env: c.get("workerEnv"), origin: c.get("listenerOrigin") },
				() => handler(c.req.raw),
			);
		}
		await next();
	});

	if (worker) {
		for (const path of workerPaths) {
			app.all(path, (c) =>
				worker.fetch(c.req.raw, c.get("workerEnv"), undefined),
			);
			app.all(`${path}/*`, (c) =>
				worker.fetch(c.req.raw, c.get("workerEnv"), undefined),
			);
		}
	}

	if (staticRoot !== null) {
		app.use("*", async (c, next) => {
			await next();
			for (const [name, value] of Object.entries(clientHeaders)) {
				c.header(name, value);
			}
		});
		app.use("/assets/*", async (c, next) => {
			await next();
			if (c.res.ok)
				c.header("Cache-Control", "public, max-age=31536000, immutable");
		});
		app.use("/assets/*", serveStatic({ root: staticRoot }));
		app.all("/assets/*", (c) => c.notFound());
		app.use("*", async (c, next) => {
			await next();
			c.header("Cache-Control", "no-cache");
		});
		app.use("*", serveStatic({ root: staticRoot }));
		app.get("*", serveStatic({ path: `${staticRoot}/index.html` }));
	}

	const onAuthorityLost = (message: unknown) => {
		const loss = authorityLossSchema.safeParse(message);
		if (loss.success) hub.retire(loss.data);
	};

	let servers: Array<ReturnType<typeof serve>> = [];
	let started: Promise<void> | undefined;
	let stopped: Promise<void> | undefined;

	function listen(
		name: string | null,
		listenPort: number,
		listenHost: string | undefined,
		originVar: string | null,
	): Promise<number> {
		const listener: ListenerBinding = { name, bound: null, originVar };
		return new Promise<number>((resolve, reject) => {
			const server = serve(
				{
					fetch: (request, bindings) => {
						return app.fetch(request, Object.assign(bindings, { listener }));
					},
					port: listenPort,
					hostname: listenHost,
					websocket: { server: wss },
				},
				(info) => {
					server.off("error", reject);
					const bound = info.port;
					listener.bound = boundHost(listenHost, bound);
					resolve(bound);
				},
			);
			server.once("error", reject);
			servers.push(server);
		});
	}

	function closeListeners(): Promise<void> {
		const closing = servers.map(
			(server) =>
				new Promise<void>((resolve, reject) => {
					server.close((error) =>
						error &&
						!("code" in error && error.code === "ERR_SERVER_NOT_RUNNING")
							? reject(error)
							: resolve(),
					);
					if ("closeAllConnections" in server) server.closeAllConnections();
				}),
		);
		servers = [];
		return Promise.all(closing).then(() => undefined);
	}

	function drainBound(): number {
		return drainBounds.length === 0
			? drainMs
			: Math.max(...drainBounds.map((of) => of()));
	}

	async function teardown(drain: boolean): Promise<unknown[]> {
		admission.close();
		stopping.abort();
		const failures: unknown[] = [];
		const bound = drain ? drainBound() : 0;
		const deadline = Date.now() + bound;
		if (drain && !(await admission.drained(bound))) {
			log.error(
				`slotform node: requests still running after ${bound} ms; closing them`,
			);
		}
		for (const socket of wss.clients) socket.terminate();
		failures.push(
			...(await releases.releaseAll(() => Math.max(0, deadline - Date.now()))),
		);
		try {
			await closeListeners();
		} catch (error) {
			failures.push(error);
		}
		return failures;
	}

	function serviceContext(name: string): ServiceContext {
		return {
			log,
			ws: hub,
			http: { port, mount, session },
			jobContext: worker ? () => worker.jobContext(env) : null,
			call: worker ? worker.callByName : null,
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
		phase: NodeStartError["phase"],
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
		subscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
		releases.defer("authority channel", () => {
			unsubscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
		});
		releases.defer("socket sweep", startSweep());
		const bound: string[] = [];
		for (const [name, extra] of Object.entries(listeners)) {
			const at = await step(
				"bind",
				`listener ${name} (port ${extra.port})`,
				() => listen(name, extra.port, extra.host, extra.originVar),
			);
			bound.push(
				`slotform node: ${name} listening on http://${extra.host ?? "localhost"}:${at}`,
			);
		}
		const main = await step("bind", `port ${port}`, () =>
			listen(null, port, host, null),
		);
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
		admission.admit();
		for (const line of bound) log.info(line);
		log.info(`${READY_LINE} http://${host ?? "localhost"}:${main}`);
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
