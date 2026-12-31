import { type AnyRouter, os } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import {
	RequestHeadersPlugin,
	ResponseHeadersPlugin,
} from "@orpc/server/plugins";
import type { RuntimePlugin } from "@slotform/cli/runtime";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import {
	type Credential,
	credentialOf,
	delegated,
	type Identity,
} from "../credential.ts";
import {
	type CallRequest,
	catalogOf,
	createExecutor,
	type Executor,
	mergeNamespaces,
} from "../execute.ts";
import { isLocalOrigin } from "../lib/local-origin.ts";
import type {
	Adapter,
	ExposedDescriptor,
	OperationPolicy,
	Outcome,
	ProvidedOperations,
	StreamPosition,
} from "../operation.ts";
import {
	createOperations,
	type JobBatch,
	type JobScheduledEvent,
} from "../procedure.ts";
import type { Operation } from "../types.ts";
import {
	DISCOVERY,
	listenerName,
	listenerOrigin,
	SLOTFORM_RESUME_HEADER,
	SLOTFORM_REVISION_HEADER,
	SLOTFORM_SUBMISSION_HEADER,
} from "../wire.ts";
import { ipLimited, ORIGINS_VAR, refused } from "./guards.ts";
import { requestLogger } from "./request-log.ts";

export { type Credential, delegated, type Identity } from "../credential.ts";
export { ipLimited, isForbiddenOrigin, RATE_LIMITER_RPC } from "./guards.ts";

/** What a direct call carries beside its input: the caller's context, the identity of the submission it belongs to, and the contract revision it was made against when it was made earlier. */
export interface DirectCall {
	context: Record<string, unknown>;
	submission?: string;
	revision?: string;
}

/** What a call through an adapter carries beside its input: the caller, the identity of the submission it belongs to, and the contract revision it was made against. */
export interface AdapterCall {
	identity: Identity;
	submission?: string;
	revision?: string;
}

export interface WorkerExport<
	TRouter extends Record<string, unknown> = Record<string, unknown>,
> {
	fetch: (
		request: Request,
		env: unknown,
		ctx: unknown,
	) => Response | Promise<Response>;
	checkEnv: (env: unknown) => void;
	readiness: () => readonly string[];
	jobContext: (env: unknown, ctx?: unknown) => Promise<Record<string, unknown>>;
	queue?: (batch: JobBatch, env: unknown, ctx: unknown) => Promise<void>;
	scheduled?: (
		controller: JobScheduledEvent,
		env: unknown,
		ctx: unknown,
	) => Promise<void>;
	/** Runs an operation directly, without a request: the same exposure-free pipeline of discovery, validation, steps, authorization, projection and result validation a remote call gets, as the caller in `context`; a stream's chunks are collected into its result (a request context, or `jobContext()` with the job's own authority). */
	call<TInput, TOutput, TDecision>(
		operation: Operation<
			TInput,
			TOutput,
			string,
			"query" | "mutation",
			TDecision
		>,
		input: TInput,
		options: DirectCall,
	): Promise<Outcome<TOutput, TDecision>>;
	/** Runs the operation named `name` directly, as `call` does, for code that holds a stored call's dotted name rather than its definition: with the `revision` the call was stored at (a policy reads it as `operation.revision`), an operation that changed since refuses as stale. An unknown name refuses as unknown. */
	callByName(
		name: string,
		input: unknown,
		options: DirectCall,
	): Promise<Outcome>;
	/** Every operation exposed to `adapter` now, by dotted name, each descriptor holding that adapter's options in `expose`. It asks no caller, so it also names what a policy hides from one. */
	exposed<A extends Adapter>(adapter: A): Record<string, ExposedDescriptor<A>>;
	/** Runs the operation named `name` as a call through `adapter`, for a plugin whose own entry (a queue, a socket, standard input) lets another program call operations: it runs as `identity`, a delegated credential, with the discovery, projection and refusals of every other adapter, so an operation not exposed to `adapter` refuses as unknown. A stream's chunks are collected into its result. The entry answers for the caller: who reaches it is who `identity` names. */
	callAs(
		adapter: Adapter,
		name: string,
		input: unknown,
		options: AdapterCall & { env: unknown; ctx?: unknown },
	): Promise<Outcome>;
	/** Serves one MCP request (`src/worker/mcp.ts`) to a caller the app established on a listener of its own, such as an agent's socket: the operations run as `identity`, a delegated credential, with the discovery, projection and refusals of every other adapter. The app answers for the listener: who reaches it is who `identity` names. Throws when the app defines no MCP. */
	mcp(
		request: Request,
		options: { env: unknown; identity: Identity; ctx?: unknown },
	): Promise<Response>;
	_router: TRouter;
}

interface PluginEntry {
	plugin: RuntimePlugin<string>;
}

interface FnEntry {
	fn: (
		ctx: Record<string, unknown>,
	) => Record<string, unknown> | Promise<Record<string, unknown>>;
}

interface MiddlewareEntry {
	middleware: MiddlewareHandler;
	afterContext?: boolean;
}

type UseEntry = PluginEntry | FnEntry | MiddlewareEntry;

function isPluginEntry(entry: UseEntry): entry is PluginEntry {
	return "plugin" in entry;
}

function isMiddlewareEntry(entry: UseEntry): entry is MiddlewareEntry {
	return "middleware" in entry;
}

function sortPluginEntries(entries: UseEntry[]): UseEntry[] {
	const pluginPositions: number[] = [];
	const pluginEntries: PluginEntry[] = [];
	entries.forEach((entry, i) => {
		if (isPluginEntry(entry)) {
			pluginPositions.push(i);
			pluginEntries.push(entry);
		}
	});

	if (pluginEntries.length <= 1) return entries;

	const byName = new Map(pluginEntries.map((e) => [e.plugin.name, e]));
	const visited = new Set<string>();
	const inStack = new Set<string>();
	const sorted: PluginEntry[] = [];

	function visit(entry: PluginEntry, stack: string[]): void {
		const name = entry.plugin.name;
		if (visited.has(name)) return;
		if (inStack.has(name)) {
			const cycleStart = stack.indexOf(name);
			const cycle = [...stack.slice(cycleStart), name];
			throw new Error(`Runtime plugin dependency cycle: ${cycle.join(" -> ")}`);
		}
		inStack.add(name);
		for (const dep of entry.plugin.dependsOn ?? []) {
			const depEntry = byName.get(dep);
			if (depEntry) visit(depEntry, [...stack, name]);
		}
		inStack.delete(name);
		visited.add(name);
		sorted.push(entry);
	}

	for (const entry of pluginEntries) {
		visit(entry, []);
	}

	const result = [...entries];
	pluginPositions.forEach((pos, i) => {
		result[pos] = sorted[i] as PluginEntry;
	});
	return result;
}

function isHonoMiddleware(fn: (...args: unknown[]) => unknown): boolean {
	return fn.length >= 2;
}

export interface AppBuilder<
	TContext extends Record<string, unknown>,
	TPluginRoutes extends Record<string, unknown> = Record<never, never>,
> {
	use<
		TName extends string,
		TProvides extends Record<string, unknown>,
		TRoutes extends Record<string, unknown>,
	>(
		plugin: RuntimePlugin<TName, TContext, TProvides, TRoutes>,
	): AppBuilder<TContext & TProvides, TPluginRoutes & TRoutes>;

	use(middleware: MiddlewareHandler): AppBuilder<TContext, TPluginRoutes>;

	use<TExtra extends Record<string, unknown>>(
		fn: (ctx: TContext) => TExtra | Promise<TExtra>,
	): AppBuilder<TContext & TExtra, TPluginRoutes>;

	useAfterContext(
		middleware: MiddlewareHandler,
	): AppBuilder<TContext, TPluginRoutes>;

	handler<TRoutes extends Record<string, unknown>>(
		consumerRoutes?: TRoutes,
		mount?: HandlerMount,
	): WorkerExport<TPluginRoutes & TRoutes>;
}

/** Operations available to the MCP adapter on this worker. */
export type McpExecutor = Pick<
	Executor,
	"catalog" | "definition" | "describe" | "discover" | "execute"
>;

/** The MCP adapter the worker opens once over its operations. */
export interface McpServer {
	open(app: { executor: McpExecutor; name: string }): {
		serve(
			request: Request,
			caller: {
				base: Record<string, unknown>;
				credential: Credential;
				session: unknown;
				env: unknown;
			},
		): Promise<Response>;
		route(c: Context, ctx: Record<string, unknown>): Promise<Response>;
	};
}

export type HandlerMount = {
	queue?: JobQueueHandler;
	scheduled?: JobScheduledHandler;
	policy?: OperationPolicy<never>;
	provided?: ProvidedOperations;
} & (
	| { mcp: McpServer; name: string; mcpPath?: string }
	| { mcp?: never; name?: never; mcpPath?: never }
);

type JobQueueHandler = (
	batch: JobBatch<never>,
	context: never,
) => Promise<void>;

type JobScheduledHandler = (
	event: JobScheduledEvent,
	context: never,
) => Promise<void>;

export type BaseContext<TEnv = unknown> = {
	env: TEnv;
	httpRequest: Request;
	credential?: Credential;
	reqHeaders: Headers;
	resHeaders: Headers;
	executionCtx: { waitUntil(promise: Promise<unknown>): void };
	[key: string]: unknown;
};

export interface EnvCheckSpec {
	name: string;
	minLength?: number;
	url?: boolean;
	devLocalhost?: boolean;
}

export interface ApiWorkerOptions {
	cors?: string[];
	devCors?: string[];
	prefix?: `/${string}`;
	envChecks?: EnvCheckSpec[];
}

type ResolvedApiOptions = Required<Pick<ApiWorkerOptions, "prefix">> &
	Pick<ApiWorkerOptions, "cors" | "devCors" | "envChecks">;

function isDevMode(env: unknown): boolean {
	return (
		(env as Record<string, unknown> | null | undefined)?.SLOTFORM_DEV === "1"
	);
}

function servedPaths(
	entries: readonly PluginEntry[],
	rpcPrefix: string,
): Array<{ path: string; serve: NonNullable<RuntimePlugin["serve"]> }> {
	const owners = new Map([[rpcPrefix, "the app's operations"]]);
	return entries.flatMap(({ plugin }) => {
		const { serve } = plugin;
		if (!serve) return [];
		return serve.paths.map((path) => {
			for (const [taken, owner] of owners)
				if (
					path === taken ||
					path.startsWith(`${taken}/`) ||
					taken.startsWith(`${path}/`)
				)
					throw new Error(
						`createWorker: the "${plugin.name}" plugin serves ${path}, which overlaps ${taken}, served by ${owner}.`,
					);
			owners.set(path, `the "${plugin.name}" plugin`);
			return { path, serve };
		});
	});
}

function assertEnvChecks(checks: EnvCheckSpec[], env: unknown): void {
	const e = env as Record<string, unknown> | null | undefined;
	const devMode = isDevMode(env);
	for (const check of checks) {
		const value = e?.[check.name];
		if (!value) {
			throw new Error(`Missing env var: ${check.name}`);
		}
		if (typeof value !== "string") continue;
		if (check.minLength !== undefined && value.length < check.minLength) {
			throw new Error(
				`Env var ${check.name} must be at least ${check.minLength} characters (got ${value.length})`,
			);
		}
		if (check.url || check.devLocalhost) {
			let parsed: URL;
			try {
				parsed = new URL(value);
			} catch {
				if (!check.url) continue;
				throw new Error(`Env var ${check.name} must be a valid URL`);
			}
			if (check.devLocalhost && devMode && !isLocalOrigin(value)) {
				throw new Error(
					`Env var ${check.name} points at ${parsed.hostname} while SLOTFORM_DEV is set; refusing to serve. Unset SLOTFORM_DEV outside local dev.`,
				);
			}
		}
	}
}

function resumeOf(headers: Headers): StreamPosition | null {
	const given = headers.get(SLOTFORM_RESUME_HEADER);
	if (given === null) return null;
	const [run = "", at = ""] = given.split(":");
	return { run, at: /^\d+$/.test(at) ? Number(at) : Number.NaN };
}

function workersContext(ctx: unknown): {
	waitUntil(promise: Promise<unknown>): void;
} {
	const given = ctx as
		| { waitUntil(promise: Promise<unknown>): void }
		| null
		| undefined;
	if (typeof given?.waitUntil !== "function") return { waitUntil: () => {} };
	return { waitUntil: (promise) => given.waitUntil(promise) };
}

export default function createWorker<TEnv = unknown>(
	options?: ApiWorkerOptions,
): AppBuilder<BaseContext<TEnv>> {
	const apiOptions: ResolvedApiOptions = {
		prefix: "/rpc",
		...options,
	};
	return createAppBuilder<BaseContext<TEnv>>([], apiOptions);
}

function createAppBuilder<
	TContext extends Record<string, unknown>,
	TPluginRoutes extends Record<string, unknown> = Record<never, never>,
>(
	entries: UseEntry[],
	apiOptions: ResolvedApiOptions,
): AppBuilder<TContext, TPluginRoutes> {
	return {
		use(
			pluginOrFn:
				| RuntimePlugin<string>
				| MiddlewareHandler
				| ((
						ctx: TContext,
				  ) => Record<string, unknown> | Promise<Record<string, unknown>>),
		) {
			if (typeof pluginOrFn === "function") {
				const fn = pluginOrFn as (...args: unknown[]) => unknown;
				const newEntries: UseEntry[] = isHonoMiddleware(fn)
					? [...entries, { middleware: fn as MiddlewareHandler }]
					: [
							...entries,
							{
								fn: fn as (
									ctx: Record<string, unknown>,
								) => Record<string, unknown> | Promise<Record<string, unknown>>,
							},
						];
				return createAppBuilder<never>(newEntries, apiOptions);
			}

			const plugin = pluginOrFn as RuntimePlugin<string>;

			const existingKeys = new Set<string>();
			for (const entry of entries) {
				if (isPluginEntry(entry)) {
					existingKeys.add(entry.plugin.name);
				}
			}
			if (existingKeys.has(plugin.name)) {
				throw new Error(
					`Context key collision: plugin "${plugin.name}" already registered`,
				);
			}

			const newEntries: UseEntry[] = [...entries, { plugin }];
			return createAppBuilder<never>(newEntries, apiOptions);
		},

		useAfterContext(middleware: MiddlewareHandler) {
			return createAppBuilder<TContext, TPluginRoutes>(
				[...entries, { middleware, afterContext: true }],
				apiOptions,
			);
		},

		handler<TRoutes extends Record<string, unknown>>(
			consumerRoutes?: TRoutes,
			mount?: HandlerMount,
		): WorkerExport<TPluginRoutes & TRoutes> {
			const {
				prefix: rpcPrefix,
				cors: corsOrigin,
				devCors: devCorsOrigin,
				envChecks,
			} = apiOptions;

			let envChecked = false;

			const effectiveOrigins = (env: unknown): string[] => {
				const origins =
					devCorsOrigin?.length && isDevMode(env)
						? [...(corsOrigin ?? []), ...devCorsOrigin]
						: (corsOrigin ?? []);
				const own = listenerOrigin(env);
				return own === null || origins.includes(own)
					? origins
					: [...origins, own];
			};

			const sortedEntries = sortPluginEntries(entries);
			const pluginEntries = sortedEntries.filter(isPluginEntry);
			const unready = pluginEntries.flatMap(
				(entry) => entry.plugin.readiness?.() ?? [],
			);

			const operations = createOperations<TContext>();

			const fullRouter = mergeNamespaces([
				...pluginEntries.flatMap((entry) => {
					const routes = entry.plugin.routes?.(operations);
					return routes
						? [{ owner: `the "${entry.plugin.name}" plugin`, routes }]
						: [];
				}),
				{ owner: "the app's routes", routes: consumerRoutes ?? {} },
			]);

			const served = servedPaths(pluginEntries, rpcPrefix);

			const executor: Executor = createExecutor(
				catalogOf(fullRouter),
				(mount?.policy as OperationPolicy | undefined) ?? null,
				mount?.provided ?? null,
				(context) => {
					const ctx = { ...context };
					for (const { plugin } of pluginEntries)
						Object.assign(ctx, plugin.reading?.(ctx));
					return ctx;
				},
			);

			const mcp = mount?.mcp?.open({ executor, name: mount.name });

			const wire: Record<string, unknown> = {};
			for (const [name, definition] of executor.catalog) {
				if (definition.expose.client !== true) continue;
				const segments = name.split(".");
				const last = segments.pop() as string;
				let node = wire;
				for (const segment of segments) {
					node[segment] ??= {};
					node = node[segment] as Record<string, unknown>;
				}
				const procedure = os
					.$context<Record<string, unknown>>()
					.route({ method: definition.kind === "query" ? "GET" : "POST" });
				const requestOf = (
					context: Record<string, unknown>,
					signal?: AbortSignal,
				): CallRequest => {
					const headers = context.reqHeaders as Headers;
					return {
						context,
						via: "client",
						revision: headers.get(SLOTFORM_REVISION_HEADER),
						submission: headers.get(SLOTFORM_SUBMISSION_HEADER),
						resume: resumeOf(headers),
						...(signal ? { signal } : {}),
					};
				};
				node[last] = definition.stream
					? procedure.handler(async function* ({ context, input, signal }) {
							yield* executor.open(name, input, requestOf(context, signal));
						})
					: procedure.handler(({ context, input }) =>
							executor.execute(name, input, requestOf(context)),
						);
			}

			const rpcHandler = new RPCHandler(wire as AnyRouter, {
				plugins: [new RequestHeadersPlugin(), new ResponseHeadersPlugin()],
			});

			const app = new Hono<{
				Variables: {
					__slotformCtx: Record<string, unknown>;
					[ORIGINS_VAR]: string[];
				};
			}>();

			if (corsOrigin !== undefined) {
				if (corsOrigin.length === 0) {
					throw new Error(
						"createWorker: cors was provided but is empty. Check app.domain / app.origins.",
					);
				}
				app.use(
					"*",
					cors({
						origin: (requestOrigin, c) => {
							const allowed = effectiveOrigins(c.env);
							if (allowed.includes("*")) return "*";
							return allowed.includes(requestOrigin) ? requestOrigin : null;
						},
						credentials: true,
					}),
				);
			}
			app.use("*", requestLogger());
			app.use("*", secureHeaders());

			app.get("/", (c) => c.json({ ok: true }));

			for (const entry of sortedEntries) {
				if (isMiddlewareEntry(entry) && !entry.afterContext) {
					app.use("*", entry.middleware);
				}
			}

			const buildContext = async (
				env: unknown,
				base: Record<string, unknown>,
			): Promise<Record<string, unknown>> => {
				if (!envChecked && envChecks && envChecks.length > 0) {
					assertEnvChecks(envChecks, env);
					envChecked = true;
					console.info(`[api] env checks passed (${envChecks.length} vars)`);
				}

				for (const entry of pluginEntries) {
					entry.plugin.validateEnv?.(env);
				}
				if (unready.length > 0 && !isDevMode(env)) {
					throw new Error(`the server is not ready:\n${unready.join("\n")}`);
				}

				let ctx: Record<string, unknown> = {
					env,
					...base,
					_devMode: isDevMode(env),
				};

				for (const entry of sortedEntries) {
					if (isPluginEntry(entry)) {
						const provided = await entry.plugin.context(env, ctx);
						ctx = { ...ctx, ...provided };
					} else if (!isMiddlewareEntry(entry)) {
						const extra = await entry.fn(ctx);
						ctx = { ...ctx, ...extra };
					}
				}
				return ctx;
			};

			app.use("*", async (c, next) => {
				const env = c.env;
				const request = c.req.raw;

				let executionCtx: { waitUntil(promise: Promise<unknown>): void };
				try {
					executionCtx = c.executionCtx;
				} catch {
					executionCtx = { waitUntil: () => {} };
				}

				const ctx = await buildContext(env, {
					httpRequest: request,
					executionCtx,
					credential: credentialOf(request.headers, env, isDevMode(env)),
				});

				c.set(ORIGINS_VAR, effectiveOrigins(env));
				c.set("__slotformCtx", ctx);
				await next();
			});

			for (const entry of sortedEntries) {
				if (isMiddlewareEntry(entry) && entry.afterContext) {
					app.use("*", entry.middleware);
				}
			}

			for (const { path, serve } of served) {
				const answer = (c: Context) =>
					serve.fetch(c.req.raw, c.env, c.get("__slotformCtx"));
				app.all(path, answer);
				app.all(`${path}/*`, answer);
			}

			app.on(["GET", "POST"], `${rpcPrefix}/*`, async (c) => {
				const contentType = c.req.header("content-type")?.toLowerCase();
				if (
					c.req.method === "POST" &&
					!contentType?.startsWith("application/json")
				) {
					return c.json({ code: "UNSUPPORTED_MEDIA_TYPE" }, 415);
				}

				const ctx = c.get("__slotformCtx");

				if (await ipLimited(c, ctx)) {
					return refused(
						"limited",
						"Too many requests. Try again in a moment.",
						429,
					);
				}

				if (c.req.path === `${rpcPrefix}/${DISCOVERY}`) {
					return c.json(
						await executor.discover(
							{
								...ctx,
								reqHeaders: c.req.raw.headers,
								resHeaders: new Headers(),
							},
							"client",
						),
					);
				}

				const { matched, response } = await rpcHandler.handle(c.req.raw, {
					prefix: rpcPrefix,
					context: ctx,
				});

				if (matched) return c.newResponse(response.body, response);

				return refused("unknown", "No such operation", 404);
			});

			if (mcp && mount?.mcpPath) {
				app.all(mount.mcpPath, (c) => mcp.route(c, c.get("__slotformCtx")));
			}

			app.onError((err, c) => {
				console.error("API Error:", err);
				return c.json(
					{
						code: "INTERNAL_SERVER_ERROR",
						message: "Internal Server Error",
					},
					500,
				);
			});

			const honoFetch = app.fetch.bind(app);
			const checkEnv = (env: unknown): void => {
				const problems: string[] = [];
				for (const check of envChecks ?? []) {
					try {
						assertEnvChecks([check], env);
					} catch (error) {
						problems.push(
							error instanceof Error ? error.message : String(error),
						);
					}
				}
				for (const entry of pluginEntries) {
					try {
						entry.plugin.validateEnv?.(env);
					} catch (error) {
						const message =
							error instanceof Error ? error.message : String(error);
						if (!problems.includes(message)) problems.push(message);
					}
				}
				if (!isDevMode(env)) problems.push(...unready);
				if (problems.length > 0) {
					throw new Error(
						`the server is not ready:\n${problems.map((line) => `  - ${line}`).join("\n")}`,
					);
				}
			};

			const jobContext = (env: unknown, ctx?: unknown) =>
				buildContext(env, {
					executionCtx: workersContext(ctx),
				});
			const queueRun = mount?.queue;
			const scheduledRun = mount?.scheduled;

			return {
				fetch: (request, env, ctx) => honoFetch(request, env, ctx as undefined),
				checkEnv,
				readiness: () => unready,
				jobContext,
				call: async (operation, input, options) => {
					const name = executor.nameOf(operation as Operation);
					if (name === null) {
						throw new Error(
							"call: the operation is not in this worker's routes",
						);
					}
					return (await executor.execute(name, input, {
						...options,
						via: "direct",
					})) as never;
				},
				callByName: (name, input, options) =>
					executor.execute(name, input, { ...options, via: "direct" }),
				exposed: executor.exposed,
				callAs: async (via, name, input, { env, ctx, identity, ...call }) =>
					executor.execute(name, input, {
						...call,
						via,
						context: {
							...(await jobContext(env, ctx)),
							credential: delegated(identity, listenerName(env)),
						},
					}),
				mcp: async (request, options) => {
					if (!mcp) {
						throw new Error(
							"mcp: the app serves no MCP; configure mcp() and add src/worker/mcp.ts",
						);
					}
					return mcp.serve(request, {
						base: await buildContext(options.env, {
							httpRequest: request,
							executionCtx: workersContext(options.ctx),
						}),
						credential: delegated(options.identity, listenerName(options.env)),
						session: options.identity.session,
						env: options.env,
					});
				},
				...(queueRun
					? {
							queue: async (batch: JobBatch, env: unknown, ctx: unknown) =>
								queueRun(
									batch as JobBatch<never>,
									(await jobContext(env, ctx)) as never,
								),
						}
					: {}),
				...(scheduledRun
					? {
							scheduled: async (
								controller: JobScheduledEvent,
								env: unknown,
								ctx: unknown,
							) =>
								scheduledRun(controller, (await jobContext(env, ctx)) as never),
						}
					: {}),
				_router: fullRouter as TPluginRoutes & TRoutes,
			};
		},
	} as AppBuilder<TContext>;
}

export function slotformContext<
	TContext extends Record<string, unknown> = BaseContext,
>(c: Context): TContext {
	const ctx = c.get("__slotformCtx") as TContext | undefined;
	if (!ctx) {
		throw new Error(
			"slotformContext: no context on this request. Register the middleware with .useAfterContext() (src/worker/middleware.context.ts), not .use().",
		);
	}
	return ctx;
}
