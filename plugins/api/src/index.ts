import { posix } from "node:path";
import type { ContributionCtx } from "@slotform/cli";
import { plugin, slot } from "@slotform/cli";
import type {
	MiddlewareSpec,
	TsExpression,
	TsImportSpec,
	TsTypeRef,
} from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { SlotformError } from "@slotform/cli/errors";
import { writeOutput } from "@slotform/cli/outputs";
import { z } from "zod";
import { isLocalOrigin } from "./lib/local-origin.ts";
import { MCP_PATH } from "./mcp-path.ts";
import { generateRouteBarrel, hasRoutableFiles } from "./node/barrel.ts";
import {
	aggregateWorker,
	middlewareCallsOf,
	middlewareImportsOf,
} from "./node/codegen.ts";
import { aggregateOperations } from "./node/operations-codegen.ts";
import { schemaSource } from "./node/schema-source.ts";
import {
	checkServer,
	readServerFile,
	readServerManifest,
	serverTypesSource as renderServerTypes,
	SERVER_MANIFEST,
	SERVER_SCHEMA,
	SERVER_TYPES,
} from "./node/server-client.ts";
import {
	type CallbackSpec,
	importSource,
	type MiddlewareCall,
	OPERATIONS_FILE,
	type PluginRuntimeEntry,
	ROUTES_BARREL,
	ROUTES_BARREL_IMPORT_SOURCE,
	ROUTES_DIR,
	WORKER_FILE,
	type WorkerPayload,
} from "./node/types.ts";
import type { EnvSpec } from "./types.ts";
import { ENTITY_NAME_RE } from "./wire.ts";

const envSpecSchema = z.object({
	name: z.string().min(1),
	devDefault: z.string(),
	validate: z
		.object({
			minLength: z.number().int().positive().optional(),
			url: z.boolean().optional(),
			devLocalhost: z.boolean().optional(),
		})
		.optional(),
}) satisfies z.ZodType<EnvSpec>;

const apiOptionsSchema = z.object({
	prefix: z
		.string()
		.refine((p) => p.startsWith("/"), {
			error: "api: prefix must start with /",
		})
		.default("/rpc"),
	env: z.array(envSpecSchema).default([]),
	entities: z
		.array(
			z.string().regex(ENTITY_NAME_RE, {
				error:
					'api: an entity name may only contain letters, digits, "_", ".", and "-"',
			}),
		)
		.default([]),
	server: z.string().min(1).optional(),
	minNativeBuild: z
		.object({
			ios: z.number().int().min(0).default(0),
			android: z.number().int().min(0).default(0),
		})
		.optional(),
});

export type ApiOptions = z.input<typeof apiOptionsSchema>;

const SOURCE = "api";

type ParsedOptions = z.output<typeof apiOptionsSchema>;

const MCP_FILE = "src/worker/mcp.ts";

const QUEUE_FILE = "src/worker/queue.ts";
const SCHEDULED_FILE = "src/worker/scheduled.ts";
const POLICY_FILE = "src/worker/policy.ts";
const PROVIDED_FILE = "src/worker/provided.ts";

const MIDDLEWARE_FILE = "src/worker/middleware.ts";
const CONTEXT_MIDDLEWARE_FILE = "src/worker/middleware.context.ts";

const WORKER_ONLY_IMPORTS = new Set([
	ROUTES_BARREL_IMPORT_SOURCE,
	...[MCP_FILE, QUEUE_FILE, SCHEDULED_FILE, PROVIDED_FILE].map(importSource),
]);

const workerImports = slot.list<TsImportSpec>({
	source: SOURCE,
	name: "workerImports",
	sortBy: (a, b) => a.source.localeCompare(b.source),
});

const pluginRuntimes = slot.list<PluginRuntimeEntry>({
	source: SOURCE,
	name: "pluginRuntimes",
	sortBy: (a, b) => a.plugin.localeCompare(b.plugin),
});

const middlewareEntries = slot.list<MiddlewareSpec>({
	source: SOURCE,
	name: "middlewareEntries",
});

const middlewareCalls = slot.derived({
	source: SOURCE,
	name: "middlewareCalls",
	inputs: { entries: middlewareEntries },
	compute: (inp): MiddlewareCall[] => middlewareCallsOf(inp.entries),
});

const middlewareImports = slot.derived({
	source: SOURCE,
	name: "middlewareImports",
	inputs: { entries: middlewareEntries },
	compute: (inp): TsImportSpec[] => middlewareImportsOf(inp.entries),
});

const routesHandler = slot.value<{ identifier: string } | null>({
	source: SOURCE,
	name: "routesHandler",
	seed: (ctx) => (hasRoutableFiles(ctx.cwd) ? { identifier: "routes" } : null),
});

const mcpAuth = slot.value<boolean>({
	source: SOURCE,
	name: "mcpAuth",
	override: true,
	seed: () => false,
});

const serverAuth = slot.value<boolean, ParsedOptions>({
	source: SOURCE,
	name: "serverAuth",
	seed: async (ctx) =>
		ctx.options.server === undefined
			? false
			: (await readServerManifest(ctx, ctx.options.server)).auth,
});

const routerTypes = slot.value<string, ParsedOptions>({
	source: SOURCE,
	name: "routerTypes",
	seed: (ctx) =>
		ctx.options.server === undefined ? WORKER_FILE : SERVER_TYPES,
});

const serverSchemaSource = slot.derived({
	source: SOURCE,
	name: "serverSchemaSource",
	compute: async (
		_inp,
		ctx: ContributionCtx<ParsedOptions>,
	): Promise<string | null> => {
		const { server } = ctx.options;
		if (server === undefined) return null;
		if (hasRoutableFiles(ctx.cwd)) {
			throw new Error(
				`api: \`server: "${server}"\` makes this app a client, which serves no operations: remove ${ROUTES_DIR} or the option.`,
			);
		}
		await checkServer(ctx, server);
		return readServerFile(ctx, server, SERVER_SCHEMA);
	},
});

const serverTypesSource = slot.derived({
	source: SOURCE,
	name: "serverTypesSource",
	compute: (_inp, ctx: ContributionCtx<ParsedOptions>): string | null =>
		ctx.options.server === undefined
			? null
			: renderServerTypes(ctx.options.server),
});

const mcpMount = slot.derived({
	source: SOURCE,
	name: "mcpMount",
	inputs: { auth: mcpAuth, handler: routesHandler },
	compute: async (
		inp,
		ctx: ContributionCtx<ParsedOptions>,
	): Promise<{ identifier: string; name: string; oauth: boolean } | null> => {
		if (!(await ctx.fileExists(MCP_FILE))) return null;
		if (inp.handler === null) {
			throw new Error(
				`api: ${MCP_FILE} lists operations of ${ROUTES_DIR}, which has no routable file.`,
			);
		}
		if (inp.auth && ctx.options.prefix === MCP_PATH) {
			throw new Error(
				`api: the prefix ${MCP_PATH} is where the MCP endpoint answers; pick another api({ prefix }).`,
			);
		}
		return { identifier: "mcp", name: ctx.app.name, oauth: inp.auth };
	},
});

function handlerMount<TIdentifier extends string>(
	name: string,
	file: string,
	identifier: TIdentifier,
	serves: "itself" | "operations",
) {
	return slot.derived({
		source: SOURCE,
		name,
		inputs: { handler: routesHandler, runtimes: pluginRuntimes },
		compute: async (
			inp,
			ctx: ContributionCtx<ParsedOptions>,
		): Promise<{ identifier: TIdentifier } | null> => {
			if (!(await ctx.fileExists(file))) return null;
			if (
				serves === "operations" &&
				inp.handler === null &&
				inp.runtimes.length === 0
			) {
				throw new Error(
					`api: ${file} applies to operations, and the worker has no routable file in ${ROUTES_DIR} and no plugin runtime.`,
				);
			}
			return { identifier };
		},
	});
}

const queueHandler = handlerMount(
	"queueHandler",
	QUEUE_FILE,
	"queue",
	"itself",
);

const scheduledHandler = handlerMount(
	"scheduledHandler",
	SCHEDULED_FILE,
	"scheduled",
	"itself",
);

const policyHandler = handlerMount(
	"policyHandler",
	POLICY_FILE,
	"policy",
	"operations",
);

const providedHandler = handlerMount(
	"providedHandler",
	PROVIDED_FILE,
	"provided",
	"operations",
);

const corsOrigins = slot.list<string>({
	source: SOURCE,
	name: "corsOrigins",
});

const devCorsOrigins = slot.list<string>({
	source: SOURCE,
	name: "devCorsOrigins",
	sortBy: (a, b) => a.localeCompare(b),
});

const devTargetOrigins = slot.list<string>({
	source: SOURCE,
	name: "devTargetOrigins",
	sortBy: (a, b) => a.localeCompare(b),
});

const nativeScheme = slot.value<string | null>({
	source: SOURCE,
	name: "nativeScheme",
	seed: () => null,
});

const localOrigins = slot.value<"dev" | "deployed">({
	source: SOURCE,
	name: "localOrigins",
	seed: () => "dev",
});

const routePrefixes = slot.list<string>({
	source: SOURCE,
	name: "routePrefixes",
	sortBy: (a, b) => a.localeCompare(b),
});

const rpcPrefix = slot.value<string, ParsedOptions>({
	source: SOURCE,
	name: "rpcPrefix",
	seed: (ctx) => ctx.options.prefix,
});

const cors = slot.derived({
	source: SOURCE,
	name: "cors",
	inputs: { extras: corsOrigins, local: localOrigins },
	compute: (inp, ctx): string[] => {
		const result =
			ctx.app.origins !== undefined
				? ctx.app.origins.filter(
						(origin) => inp.local === "deployed" || !isLocalOrigin(origin),
					)
				: [
						`https://${ctx.app.domain}`,
						`https://app.${ctx.app.domain}`,
						...inp.extras,
					];
		const hasWildcard = result.includes("*");
		const hasSpecific = result.some((o) => o !== "*");
		if (hasWildcard && hasSpecific) {
			throw new Error(
				`api.cors: "*" mixed with specific origins (${result
					.filter((o) => o !== "*")
					.join(
						", ",
					)}); wildcard semantics are undefined when combined with explicit origins.`,
			);
		}
		return result;
	},
});

const callbacks = slot.map<CallbackSpec>({
	source: SOURCE,
	name: "callbacks",
});

const builtWorkerReadiness = slot.value<
	(() => Promise<readonly string[]>) | null
>({
	source: SOURCE,
	name: "builtWorkerReadiness",
	seed: () => null,
});

const env = slot.list<EnvSpec>({
	source: SOURCE,
	name: "env",
	uniqueBy: (e) => e.name,
});

const envType = slot.value<TsTypeRef | null>({
	source: SOURCE,
	name: "envType",
	override: true,
	seed: () => null,
});

const workerBase = slot.derived({
	source: SOURCE,
	name: "workerBase",
	inputs: {
		cors,
		devCors: devCorsOrigins,
		devTargets: devTargetOrigins,
		env,
		envType,
	},
	compute: (inp, ctx: ContributionCtx<ParsedOptions>): TsExpression => {
		const properties: Array<{ key: string; value: TsExpression }> = [
			{
				key: "prefix",
				value: { kind: "string", value: ctx.options.prefix },
			},
		];
		properties.push({
			key: "cors",
			value: {
				kind: "array",
				items: inp.cors.map((o) => ({ kind: "string", value: o })),
			},
		});
		const devCors = [...inp.devCors, ...inp.devTargets];
		if (devCors.length > 0) {
			properties.push({
				key: "devCors",
				value: {
					kind: "array",
					items: devCors.map((o) => ({ kind: "string", value: o })),
				},
			});
		}
		if (inp.env.length > 0) {
			properties.push({
				key: "envChecks",
				value: {
					kind: "array",
					items: inp.env.map((s) => {
						const props: Array<{ key: string; value: TsExpression }> = [
							{ key: "name", value: { kind: "string", value: s.name } },
						];
						if (s.validate?.minLength !== undefined) {
							props.push({
								key: "minLength",
								value: { kind: "number", value: s.validate.minLength },
							});
						}
						if (s.validate?.url) {
							props.push({
								key: "url",
								value: { kind: "boolean", value: true },
							});
						}
						if (s.validate?.devLocalhost) {
							props.push({
								key: "devLocalhost",
								value: { kind: "boolean", value: true },
							});
						}
						return { kind: "object" as const, properties: props };
					}),
				},
			});
		}
		return {
			kind: "call",
			callee: { kind: "identifier", name: "createWorker" },
			args: [{ kind: "object", properties }],
			...(inp.envType ? { typeArgs: [inp.envType] } : {}),
		};
	},
});

const rbacStatements = slot.value<Record<string, readonly string[]> | null>({
	source: SOURCE,
	name: "rbacStatements",
	override: true,
	seed: () => null,
});

const entities = slot.list<string>({
	source: SOURCE,
	name: "entities",
	sortBy: (a, b) => a.localeCompare(b),
	uniqueBy: (e) => e,
});

const routeBarrelSource = slot.derived({
	source: SOURCE,
	name: "routeBarrelSource",
	compute: (_inp, ctx): string | null => {
		if (!hasRoutableFiles(ctx.cwd)) return null;
		return generateRouteBarrel(ctx.cwd);
	},
});

const workerSource = slot.derived({
	source: SOURCE,
	name: "workerSource",
	inputs: {
		imports: workerImports,
		base: workerBase,
		runtimes: pluginRuntimes,
		middlewareCalls,
		middlewareImports,
		handler: routesHandler,
		mcp: mcpMount,
		queue: queueHandler,
		scheduled: scheduledHandler,
		policy: policyHandler,
		provided: providedHandler,
		callbacks,
	},
	compute: (inp, ctx: ContributionCtx<ParsedOptions>): string | null => {
		if (ctx.options.server !== undefined) return null;

		const payload: WorkerPayload = {
			imports: [...inp.imports, ...inp.middlewareImports],
			base: inp.base,
			pluginRuntimes: inp.runtimes,
			middlewareChain: inp.middlewareCalls,
			handler: inp.handler,
			mcp: inp.mcp,
			queue: inp.queue,
			scheduled: inp.scheduled,
			policy: inp.policy,
			provided: inp.provided,
			callbacks: inp.callbacks,
		};
		return aggregateWorker(payload);
	},
});

const operationsSource = slot.derived({
	source: SOURCE,
	name: "operationsSource",
	inputs: {
		base: workerBase,
		runtimes: pluginRuntimes,
		imports: workerImports,
		middlewareCalls,
		middlewareImports,
		statements: rbacStatements,
		entities,
		handler: routesHandler,
	},
	compute: (inp, ctx: ContributionCtx<ParsedOptions>): string | null => {
		if (ctx.options.server !== undefined) return null;
		const procedureImports = (imports: TsImportSpec[]) =>
			imports.filter((imp) => !WORKER_ONLY_IMPORTS.has(imp.source));
		return aggregateOperations({
			base: inp.base,
			runtimes: inp.runtimes,
			imports: procedureImports(inp.imports),
			middlewareChain: inp.middlewareCalls,
			middlewareImports: procedureImports(inp.middlewareImports),
			statements: inp.statements,
			entities: inp.entities,
		});
	},
});

export const api = plugin("api", {
	label: "API",

	schema: apiOptionsSchema,
	requires: (options) =>
		options.server === undefined ? [{ oneOf: ["cloudflare", "node"] }] : [],

	guide: [
		{
			page: "operations",
			trigger:
				"Adding or changing an endpoint the app calls: `query()` and `mutation()` options, input, output, middleware, refusals, policy or outcomes",
		},
		{
			page: "middleware",
			trigger:
				"Guarding every request, or adding a raw route outside the RPC tree (an upload, a webhook)",
		},
		{
			page: "mcp",
			trigger:
				"Letting an MCP client call operations, over OAuth or as an identity the app established (`worker.mcp`, an agent on its own socket): `src/worker/mcp.ts`, or `defineMcp`",
		},
		{
			page: "background",
			trigger: "Running work outside a request: a queue message or a cron",
		},
		{
			page: "client",
			trigger:
				"Calling the API from the app: the typed client, queries, drawing a not-found state or cache invalidation",
		},
		{
			page: "config",
			trigger:
				"Changing `api()`'s options, or adding an env var the worker code reads",
		},
		{
			page: "utilities",
			trigger:
				"Paginating a list query (cursor or window), sorting it, acting on a selection of its query, or turning a name into a slug",
		},
	],

	commands: {
		call: {
			description:
				"Call an operation as the caller a token names, or list what that caller may discover",
			options: {
				url: {
					type: "string" as const,
					description: "The app's RPC endpoint, like http://localhost:8787/rpc",
				},
				operation: {
					type: "string" as const,
					description: "The dotted name; without it, list the operations",
				},
				input: {
					type: "string" as const,
					description: "The input as JSON",
				},
				token: {
					type: "string" as const,
					description: "A bearer credential for the caller",
				},
			},
			handler: async (_ctx, flags) => {
				const { callOperation, discoverOperations, EXIT } = await import(
					"./cli.ts"
				);
				if (typeof flags.url !== "string") {
					throw new Error("call: pass --url, the app's RPC endpoint");
				}
				const transport = {
					url: flags.url,
					headers:
						typeof flags.token === "string"
							? { authorization: `Bearer ${flags.token}` }
							: undefined,
				};
				if (typeof flags.operation !== "string") {
					process.stdout.write(
						`${JSON.stringify(await discoverOperations(transport), null, 2)}\n`,
					);
					return;
				}
				const outcome = await callOperation(
					transport,
					flags.operation,
					typeof flags.input === "string" ? JSON.parse(flags.input) : undefined,
				);
				process.stdout.write(`${JSON.stringify(outcome, null, 2)}\n`);
				process.exitCode = EXIT[outcome.status];
			},
		},
	},

	slots: {
		workerImports,
		pluginRuntimes,
		middlewareEntries,
		middlewareCalls,
		middlewareImports,
		routesHandler,
		mcpAuth,
		serverAuth,
		routerTypes,
		serverSchemaSource,
		serverTypesSource,
		mcpMount,
		queueHandler,
		scheduledHandler,
		policyHandler,
		providedHandler,
		corsOrigins,
		devCorsOrigins,
		devTargetOrigins,
		nativeScheme,
		routePrefixes,
		rpcPrefix,
		cors,
		callbacks,
		builtWorkerReadiness,
		env,
		envType,
		workerBase,
		workerSource,
		routeBarrelSource,
		rbacStatements,
		localOrigins,
		entities,
		operationsSource,
	},

	contributes: (self) => [
		cliSlots.buildSteps.contribute(async (ctx) => {
			const read = await ctx.resolve(self.slots.builtWorkerReadiness);
			if (read === null) return undefined;
			return {
				name: "worker-readiness",
				phase: "post" as const,
				run: async () => {
					const missing = await read();
					if (missing.length === 0) return;
					throw new SlotformError(
						`the built worker is not ready, so the build fails and nothing deploys:\n${missing.map((line) => `  - ${line}`).join("\n")}`,
						"WORKER_NOT_READY",
					);
				},
			};
		}),
		self.slots.routePrefixes.contribute(() => self.options.prefix),
		self.slots.routePrefixes.contribute(async (ctx) =>
			(await ctx.resolve(self.slots.mcpMount))?.oauth ? MCP_PATH : undefined,
		),
		self.slots.env.contribute(() => self.options.env),
		self.slots.entities.contribute(() => self.options.entities),
		self.slots.devCorsOrigins.contribute(async (ctx) =>
			(await ctx.resolve(self.slots.localOrigins)) === "dev"
				? ctx.app.origins?.filter(isLocalOrigin)
				: undefined,
		),
		self.slots.workerImports.contribute(
			(): TsImportSpec => ({
				source: "@slotform/api/runtime",
				default: "createWorker",
			}),
		),

		self.slots.workerImports.contribute(async (ctx) => {
			const handler = await ctx.resolve(self.slots.routesHandler);
			if (!handler) return undefined;
			return {
				source: ROUTES_BARREL_IMPORT_SOURCE,
				namespace: handler.identifier,
			};
		}),

		self.slots.workerImports.contribute(
			async (ctx): Promise<TsImportSpec | undefined> => {
				const mount = await ctx.resolve(self.slots.mcpMount);
				if (!mount) return undefined;
				return { source: importSource(MCP_FILE), default: mount.identifier };
			},
		),

		self.slots.workerImports.contribute(
			async (ctx): Promise<TsImportSpec | undefined> => {
				const mount = await ctx.resolve(self.slots.queueHandler);
				if (!mount) return undefined;
				return { source: importSource(QUEUE_FILE), default: mount.identifier };
			},
		),
		self.slots.workerImports.contribute(
			async (ctx): Promise<TsImportSpec | undefined> => {
				const mount = await ctx.resolve(self.slots.scheduledHandler);
				if (!mount) return undefined;
				return {
					source: importSource(SCHEDULED_FILE),
					default: mount.identifier,
				};
			},
		),

		self.slots.workerImports.contribute(
			async (ctx): Promise<TsImportSpec | undefined> => {
				const mount = await ctx.resolve(self.slots.policyHandler);
				if (!mount) return undefined;
				return { source: importSource(POLICY_FILE), default: mount.identifier };
			},
		),

		self.slots.workerImports.contribute(
			async (ctx): Promise<TsImportSpec | undefined> => {
				const mount = await ctx.resolve(self.slots.providedHandler);
				if (!mount) return undefined;
				return {
					source: importSource(PROVIDED_FILE),
					default: mount.identifier,
				};
			},
		),

		self.slots.middlewareEntries.contribute((): MiddlewareSpec | undefined => {
			const floor = self.options.minNativeBuild;
			if (!floor || (floor.ios === 0 && floor.android === 0)) return undefined;
			return {
				imports: [
					{ source: "@slotform/api/version-gate", named: ["versionGate"] },
				],
				call: {
					kind: "call",
					callee: { kind: "identifier", name: "versionGate" },
					args: [
						{
							kind: "object",
							properties: [
								{ key: "ios", value: { kind: "number", value: floor.ios } },
								{
									key: "android",
									value: { kind: "number", value: floor.android },
								},
								{
									key: "prefix",
									value: { kind: "string", value: self.options.prefix },
								},
							],
						},
					],
				},
				phase: "after-cors",
				order: 0,
			};
		}),

		self.slots.middlewareEntries.contribute(async (ctx) => {
			if (!(await ctx.fileExists(MIDDLEWARE_FILE))) return undefined;
			return {
				imports: [
					{ source: importSource(MIDDLEWARE_FILE), default: "middleware" },
				],
				call: { kind: "identifier", name: "middleware" },
				phase: "before-routes",
				order: 100,
			} as MiddlewareSpec;
		}),

		self.slots.middlewareEntries.contribute(async (ctx) => {
			if (!(await ctx.fileExists(CONTEXT_MIDDLEWARE_FILE))) return undefined;
			return {
				imports: [
					{
						source: importSource(CONTEXT_MIDDLEWARE_FILE),
						default: "contextMiddleware",
					},
				],
				call: { kind: "identifier", name: "contextMiddleware" },
				phase: "after-context",
				order: 100,
			} as MiddlewareSpec;
		}),

		cliSlots.tsconfigPaths.contribute(() => ({
			"virtual:slotform-operations": [`./${OPERATIONS_FILE}`],
		})),

		emitArtifact(WORKER_FILE, self.slots.workerSource),
		emitArtifact(OPERATIONS_FILE, self.slots.operationsSource),

		cliSlots.postWrite.contribute(async (ctx) => {
			if (self.options.server !== undefined) return undefined;
			const auth = await ctx.resolve(self.slots.serverAuth);
			return async () => [
				{
					path: SERVER_SCHEMA,
					content: await schemaSource(ctx.cwd, ctx.env),
				},
				{ path: SERVER_MANIFEST, content: `${JSON.stringify({ auth })}\n` },
			];
		}),

		emitArtifact(SERVER_SCHEMA, self.slots.serverSchemaSource),
		emitArtifact(SERVER_TYPES, self.slots.serverTypesSource),
		cliSlots.devWatchers.contribute((ctx) => {
			const { server } = self.options;
			if (server === undefined) return undefined;
			return {
				name: "server-schema",
				paths: posix.join(posix.normalize(server), SERVER_SCHEMA),
				debounce: 300,
				async handler() {
					await writeOutput(
						ctx.cwd,
						SERVER_SCHEMA,
						await readServerFile(ctx, server, SERVER_SCHEMA),
						SOURCE,
					);
					ctx.log.info("Server schema copied");
				},
			};
		}),

		emitArtifact(ROUTES_BARREL, self.slots.routeBarrelSource),

		cliSlots.devWatchers.contribute((ctx) => ({
			name: "api-routes",
			paths: `${ROUTES_DIR}/**`,
			ignore: ["**/index.ts"],
			debounce: 300,
			async handler(_path, type) {
				if (type !== "add" && type !== "unlink") return;
				await writeOutput(
					ctx.cwd,
					ROUTES_BARREL,
					generateRouteBarrel(ctx.cwd),
					SOURCE,
				);
				ctx.log.info("Route barrel regenerated");
			},
		})),
	],
});

export type { CallbackSpec, PluginRuntimeEntry } from "./node/types.ts";
export type { Middleware } from "./procedure.ts";
