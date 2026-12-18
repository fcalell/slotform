import { AsyncLocalStorage } from "node:async_hooks";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import type { ServerResponse } from "node:http";
import { serve, upgradeWebSocket } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { AUTHORITY_LOST_CHANNEL } from "@slotform/api/wire";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { WebSocketServer } from "ws";
import { z } from "zod";
import type { NodeListenerOptions } from "../types.ts";
import {
	boundHost,
	isDev,
	listenerAdmits,
	listenerEnv,
	mainAdmits,
	originOf,
} from "./listeners.ts";
import { READY_LINE, type ServiceLogger } from "./log.ts";
import type { ServiceSpec, ServiceStop } from "./service.ts";
import type { NodeWorker } from "./worker.ts";
import { authorizeUpgrade, hasAuth, mountSession } from "./ws-guard.ts";
import {
	type ConnectionSession,
	createWsHub,
	type HubCaller,
} from "./ws-hub.ts";

export interface NodeServerOptions {
	port: number;
	host?: string;
	origins?: string[];
	listeners?: Record<string, NodeListenerOptions>;
	maxBody?: number;
	maxFrame?: number;
	worker: NodeWorker | null;
	workerPaths?: string[];
	staticRoot: string | null;
	clientHeaders?: Record<string, string>;
	services?: ReadonlyArray<ServiceSpec | readonly ServiceSpec[]>;
	env: NodeJS.ProcessEnv;
	log?: ServiceLogger;
}

export interface NodeServer {
	start(): Promise<void>;
	stop(): Promise<void>;
}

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
		organizationId: z.string(),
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
		env,
		log = consoleLog,
	} = options;
	const services = (options.services ?? []).flat();
	const { hub, connectionHandlers, startSweep } = createWsHub(log);
	const wss = new WebSocketServer({
		noServer: true,
		...(options.maxFrame !== undefined && { maxPayload: options.maxFrame }),
	});

	let stopSweep: (() => void) | undefined;

	const app = new Hono<{
		Bindings: Bindings;
		Variables: {
			wsCaller: HubCaller;
			workerEnv: unknown;
			listenerOrigin: string | null;
		};
	}>();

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

	if (options.maxBody !== undefined)
		app.use("*", bodyLimit({ maxSize: options.maxBody }));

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
		app.use("*", serveStatic({ root: staticRoot }));
		app.get("*", serveStatic({ path: `${staticRoot}/index.html` }));
	}

	const onAuthorityLost = (message: unknown) => {
		const loss = authorityLossSchema.safeParse(message);
		if (loss.success) hub.retire(loss.data);
	};

	const stops: Array<{ name: string; stop: ServiceStop }> = [];
	let servers: Array<ReturnType<typeof serve>> = [];
	let shuttingDown = false;

	async function startServices(): Promise<void> {
		const context = {
			log,
			ws: hub,
			http: { port, mount, session },
			jobContext: worker ? () => worker.jobContext(env) : null,
		};
		for (const service of services) {
			const stop = await service.start(context);
			if (stop) stops.push({ name: service.name, stop });
			log.info(`service ${service.name}: started`);
		}
		for (const service of services) {
			if (!service.ready) continue;
			const stop = await service.ready(context);
			if (stop) stops.push({ name: service.name, stop });
			log.info(`service ${service.name}: ready`);
		}
	}

	async function stopServices(): Promise<void> {
		for (const entry of [...stops].reverse()) {
			try {
				await entry.stop();
			} catch (error) {
				log.error(`service ${entry.name}: stop failed: ${String(error)}`);
			}
		}
		stops.length = 0;
	}

	function closeIdle(): void {
		for (const server of servers) {
			if ("closeIdleConnections" in server) server.closeIdleConnections();
		}
	}

	async function stop(): Promise<void> {
		if (shuttingDown) return;
		shuttingDown = true;
		stopSweep?.();
		unsubscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
		await stopServices();
		for (const socket of wss.clients) {
			socket.terminate();
		}
		await Promise.all(
			servers.map(
				(server) =>
					new Promise<void>((resolve, reject) => {
						server.close((error) => (error ? reject(error) : resolve()));
						closeIdle();
					}),
			),
		);
		servers = [];
	}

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
			server.on("request", (_request, response: ServerResponse) => {
				response.once("finish", () => {
					if (shuttingDown) setImmediate(closeIdle);
				});
			});
			servers.push(server);
		});
	}

	async function start(): Promise<void> {
		try {
			worker?.checkEnv(env);
			subscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
			stopSweep = startSweep();
			await startServices();
			for (const [name, extra] of Object.entries(listeners)) {
				const bound = await listen(
					name,
					extra.port,
					extra.host,
					extra.originVar,
				);
				log.info(
					`slotform node: ${name} listening on http://${extra.host ?? "localhost"}:${bound}`,
				);
			}
			const bound = await listen(null, port, host, null);
			log.info(`${READY_LINE} http://${host ?? "localhost"}:${bound}`);
			process.once("SIGINT", () => void shutdown());
			process.once("SIGTERM", () => void shutdown());
		} catch (error) {
			log.error(`slotform node: failed to start: ${String(error)}`);
			await stopServices();
			process.exit(1);
		}
	}

	async function shutdown(): Promise<void> {
		try {
			await stop();
			process.exit(0);
		} catch (error) {
			log.error(`slotform node: shutdown failed: ${String(error)}`);
			process.exit(1);
		}
	}

	return { start, stop };
}
