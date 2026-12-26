import { AsyncLocalStorage } from "node:async_hooks";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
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
	NodeStartError,
	type Release,
	type StartPhase,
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
import type { ServiceHttp } from "./service.ts";
import type { NodeWorker } from "./worker.ts";
import { authorizeUpgrade, hasAuth, mountSession } from "./ws-guard.ts";
import {
	type ConnectionSession,
	createWsHub,
	type HubCaller,
	type WsHub,
} from "./ws-hub.ts";

export interface HttpOptions {
	port: number;
	host?: string;
	origins?: string[];
	listeners?: Record<string, NodeListenerOptions>;
	maxBody?: number;
	streamed?: readonly string[];
	maxFrame?: number;
	workerPaths?: string[];
	/** The built web client's folder: a path from the working directory, or a URL. */
	staticRoot?: string | URL | null;
	clientHeaders?: Record<string, string>;
}

export interface HttpServer {
	readonly ws: WsHub;
	readonly http: ServiceHttp;
	open(start: {
		step<T>(
			phase: StartPhase,
			subject: string,
			run: () => T | Promise<T>,
		): Promise<T>;
		defer(name: string, release: Release): void;
	}): Promise<void>;
	admit(): void;
	close(left: number): Promise<void>;
}

/** What `serveHttp` makes. Given the environment it settles its address, and given the app's worker it makes the server, which opens nothing yet. */
export type HttpEntry = (
	env: NodeJS.ProcessEnv,
) => (app: { worker: NodeWorker | null; log: ServiceLogger }) => HttpServer;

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

interface Address {
	port: number;
	host: string | undefined;
}

function addressOf(
	{ port, host }: HttpOptions,
	env: NodeJS.ProcessEnv,
): Address {
	if (isDev(env)) return { port, host };
	const given = env.PORT?.trim();
	const chosen = given ? Number(given) : port;
	if (!Number.isInteger(chosen) || chosen < 0 || chosen > 65535) {
		throw new NodeStartError(
			"environment",
			"PORT",
			new Error(`PORT is not a port number: ${JSON.stringify(given)}`),
		);
	}
	return { port: chosen, host: env.HOST?.trim() || host };
}

function fromCwd(root: string | URL | null | undefined): string | null {
	return root instanceof URL
		? relative(process.cwd(), fileURLToPath(root)) || "."
		: (root ?? null);
}

/** The listeners of a Node server: the app's operations, web client, sockets and mounted routes on a port, behind the origin check. The configured port and host give way to the `PORT` and `HOST` env vars when the process runs in production (a container or a process manager sets them, no rebuild). A server run without it opens no port. */
export function serveHttp(options: HttpOptions): HttpEntry {
	return (env) => {
		const address = addressOf(options, env);
		return ({ worker, log }) =>
			createHttpServer({ ...options, ...address, env, worker, log });
	};
}

function createHttpServer(
	options: HttpOptions &
		Address & {
			env: NodeJS.ProcessEnv;
			worker: NodeWorker | null;
			log: ServiceLogger;
		},
): HttpServer {
	const {
		port,
		host,
		env,
		worker,
		log,
		origins,
		listeners = {},
		workerPaths = [],
		clientHeaders = {},
	} = options;
	const staticRoot = fromCwd(options.staticRoot);
	const { hub, connectionHandlers, startSweep } = createWsHub(log);
	const wss = new WebSocketServer({
		noServer: true,
		...(options.maxFrame !== undefined && { maxPayload: options.maxFrame }),
	});
	const admission = createAdmission();
	const bound: string[] = [];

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

	return {
		ws: hub,
		http: { port, mount, session },
		async open({ step, defer }) {
			defer("listeners", closeListeners);
			subscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
			defer("authority channel", () => {
				unsubscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
			});
			defer("socket sweep", startSweep());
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
			const at = await step("bind", `port ${port}`, () =>
				listen(null, port, host, null),
			);
			bound.push(`${READY_LINE} on http://${host ?? "localhost"}:${at}`);
		},
		admit() {
			admission.admit();
			for (const line of bound) log.info(line);
		},
		async close(left) {
			admission.close();
			if (!(await admission.drained(left))) {
				log.error(
					`slotform node: requests still running after ${left} ms; closing them`,
				);
			}
			for (const socket of wss.clients) socket.terminate();
		},
	};
}
