import {
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { basename, join, relative } from "node:path";
import { api } from "@slotform/api";
import { isLocalOrigin } from "@slotform/api/local-origin";
import type { ContributionCtx, Slot } from "@slotform/cli";
import { GENERATED_DIR, plugin, slot, slotsOf } from "@slotform/cli";
import type { TsTypeRef } from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { writeOutput } from "@slotform/cli/outputs";
import type { screens } from "@slotform/screens";
import type { vite } from "@slotform/vite";
import { generateServiceBarrel, hasServiceFiles } from "./node/barrel.ts";
import { bundleServer } from "./node/bundle.ts";
import { aggregateServer, bundleDir } from "./node/codegen.ts";
import { builtServerReadiness } from "./node/readiness.ts";
import { READY_LINE } from "./server/log.ts";
import {
	type BootEntry,
	type CodegenServerPayload,
	type NodeListenerOptions,
	type NodeOptions,
	type NodeOptionsResolved,
	nodeOptionsSchema,
	type ServiceEntry,
} from "./types.ts";

const SOURCE = "node";

const serverPort = slot.value<number, NodeOptions>({
	source: SOURCE,
	name: "serverPort",
	seed: (ctx) => ctx.options.port ?? 8788,
});

const serverHost = slot.value<string | null, NodeOptions>({
	source: SOURCE,
	name: "serverHost",
	seed: (ctx) => ctx.options.host ?? null,
});

const serverListeners = slot.value<
	Record<string, NodeListenerOptions>,
	NodeOptionsResolved
>({
	source: SOURCE,
	name: "serverListeners",
	seed: (ctx) => ctx.options.listeners,
});

const services = slot.list<ServiceEntry>({
	source: SOURCE,
	name: "services",
	sortBy: (a, b) => a.name.localeCompare(b.name),
	uniqueBy: (e) => e.name,
});

const consumerServices = slot.value<{ identifier: string } | null>({
	source: SOURCE,
	name: "consumerServices",
	seed: (ctx) => (hasServiceFiles(ctx.cwd) ? { identifier: "services" } : null),
});

const serviceBarrelSource = slot.derived({
	source: SOURCE,
	name: "serviceBarrelSource",
	inputs: { consumer: consumerServices },
	compute: (inp, ctx): string | null =>
		inp.consumer === null ? null : generateServiceBarrel(ctx.cwd),
});

const serverBounds = slot.value<
	{ body: number; frame: number; drain: number },
	NodeOptionsResolved
>({
	source: SOURCE,
	name: "serverBounds",
	seed: (ctx) => ctx.options.bounds,
});

const bootEntries = slot.list<BootEntry>({
	source: SOURCE,
	name: "bootEntries",
	sortBy: (a, b) => a.name.localeCompare(b.name),
	uniqueBy: (e) => e.name,
});

const serverInputs = {
	port: serverPort,
	host: serverHost,
	listeners: serverListeners,
	bounds: serverBounds,
	entries: services,
	consumer: consumerServices,
	worker: api.slots.workerSource,
	prefixes: api.slots.routePrefixes,
	origins: api.slots.cors,
	boot: bootEntries,
};

const viteSlots = slotsOf<typeof vite>("vite");
const screensSlots = slotsOf<typeof screens>("screens");

interface Web {
	staticRoot: string | null;
	clientHeaders: Record<string, string>;
}

async function webOf(ctx: ContributionCtx): Promise<Web> {
	if (!ctx.has("vite")) return { staticRoot: null, clientHeaders: {} };
	return {
		staticRoot: await ctx.resolve(viteSlots.outDir),
		clientHeaders: await ctx.resolve(viteSlots.clientHeaders),
	};
}

function serverPayload(
	inp: {
		[K in keyof typeof serverInputs]: (typeof serverInputs)[K] extends Slot<
			infer T
		>
			? T
			: never;
	},
	web: Web,
	bundle: boolean,
): CodegenServerPayload | null {
	const hasWorker = inp.worker !== null;
	const hasConsumerServices = inp.consumer !== null;
	if (
		!hasWorker &&
		!hasConsumerServices &&
		inp.entries.length === 0 &&
		web.staticRoot === null
	) {
		return null;
	}
	return {
		port: inp.port,
		host: inp.host,
		origins: inp.origins,
		listeners: inp.listeners,
		bounds: inp.bounds,
		hasWorker,
		workerPaths: inp.prefixes,
		staticRoot: web.staticRoot,
		clientHeaders: web.clientHeaders,
		hasConsumerServices,
		services: inp.entries,
		boot: inp.boot,
		bundle,
	};
}

const serverBundleSource = slot.derived({
	source: SOURCE,
	name: "serverBundleSource",
	inputs: serverInputs,
	compute: async (inp, ctx): Promise<string | null> => {
		const payload = serverPayload(inp, await webOf(ctx), true);
		return payload === null ? null : aggregateServer(payload);
	},
});

const serverSource = slot.derived({
	source: SOURCE,
	name: "serverSource",
	inputs: {
		...serverInputs,
		queue: api.slots.queueHandler,
		scheduled: api.slots.scheduledHandler,
	},
	compute: async (inp, ctx): Promise<string | null> => {
		for (const mount of [inp.queue, inp.scheduled]) {
			if (mount !== null) {
				const file = `src/worker/${mount.identifier}.ts`;
				throw new Error(
					`node: ${file} runs on the Cloudflare target; on node, use a service in src/server/services.`,
				);
			}
		}
		const payload = serverPayload(inp, await webOf(ctx), false);
		return payload === null ? null : aggregateServer(payload);
	},
});

function devEnv(
	declared: ReadonlyArray<{ name: string; devDefault: string }>,
	env: NodeJS.ProcessEnv,
): Record<string, string> {
	const dev: Record<string, string> = { SLOTFORM_DEV: "1" };
	for (const spec of declared) {
		if (env[spec.name] === undefined) dev[spec.name] = spec.devDefault;
	}
	return dev;
}

function workspacePackages(cwd: string): string[] {
	const manifest = JSON.parse(
		readFileSync(join(cwd, "package.json"), "utf8"),
	) as {
		dependencies?: Record<string, string>;
		devDependencies?: Record<string, string>;
	};
	return Object.entries({
		...manifest.devDependencies,
		...manifest.dependencies,
	})
		.filter(([, range]) => range.startsWith("workspace:"))
		.flatMap(([name]) => {
			const root = realpathSync(join(cwd, "node_modules", name));
			return readdirSync(root)
				.filter((entry) => entry !== "node_modules")
				.map((entry) => join(root, entry));
		});
}

export const node = plugin("node", {
	label: "Node server",

	schema: nodeOptionsSchema,

	requires: ["api"],

	devDependencies: {
		esbuild: "^0.28.2",
	},

	guide: [
		{
			page: "server",
			trigger:
				"Running the app as a Node server: `node()` options, a further listener and the Host rule, sqlite, env vars, dev or production",
		},
		{
			page: "services",
			trigger:
				"Adding a background service or a raw HTTP mount to the Node server",
		},
		{
			page: "channels",
			trigger:
				"Adding a WebSocket channel to the Node server, subscribing to one from the app, or deciding who a channel or a mount lets in",
		},
		{
			page: "bundle",
			trigger:
				"Shipping the Node server as a directory (`dist/server/`), or writing a worker thread, a directory of modules or a `src/bin/` tool the bundle must carry",
		},
		{
			page: "live",
			trigger:
				"Drawing a WebSocket channel's data on a screen: a channel read held by a frame",
		},
	],

	slots: {
		serverPort,
		serverHost,
		serverListeners,
		serverBounds,
		services,
		consumerServices,
		bootEntries,
		serviceBarrelSource,
		serverSource,
		serverBundleSource,
	},

	contributes: (self) => [
		api.slots.envType.contribute(
			async (ctx): Promise<TsTypeRef | undefined> => {
				const declared = await ctx.resolve(api.slots.env);
				if (declared.length === 0) return undefined;
				return {
					kind: "object",
					members: declared.map((spec) => ({
						name: spec.name,
						type: { kind: "reference", name: "string" },
						readonly: true,
					})),
				};
			},
		),

		emitArtifact(`${GENERATED_DIR}/server.ts`, self.slots.serverSource),
		emitArtifact(
			"src/server/services/index.ts",
			self.slots.serviceBarrelSource,
		),

		cliSlots.buildSteps.contribute(async (ctx) => {
			const source = await ctx.resolve(self.slots.serverBundleSource);
			if (source === null)
				throw new Error(
					"Node has nothing to run: configure api() with a server, vite() for a client, or add a service under src/server/services.",
				);
			const { staticRoot } = await webOf(ctx);
			const copies = (await ctx.resolve(self.slots.bootEntries)).flatMap(
				(entry) => entry.copy ?? [],
			);
			return {
				name: "node-bundle",
				phase: "post" as const,
				async run() {
					const entry = join(ctx.cwd, GENERATED_DIR, "server.bundle.ts");
					writeFileSync(entry, source);
					const outDir = join(ctx.cwd, bundleDir(staticRoot));
					const { native, bins } = await bundleServer({
						cwd: ctx.cwd,
						entry,
						outDir,
						copies,
					});
					const kept = Object.keys(native);
					ctx.log.success(
						`Bundled the server into ${outDir.slice(ctx.cwd.length + 1)}/server.mjs` +
							(kept.length > 0 ? ` (native: ${kept.join(", ")})` : "") +
							(bins.length > 0 ? `, tools: ${bins.join(", ")}` : ""),
					);
				},
			};
		}),

		api.slots.builtWorkerReadiness.contribute(async (ctx) => {
			if ((await ctx.resolve(self.slots.serverBundleSource)) === null)
				return undefined;
			return () => builtServerReadiness({ cwd: ctx.cwd, env: ctx.env });
		}),

		screensSlots.serveTargets.contribute(async (ctx) => {
			if ((await ctx.resolve(api.slots.workerSource)) === null)
				return undefined;
			const entries = await ctx.resolve(self.slots.services);
			const consumer = await ctx.resolve(self.slots.consumerServices);
			const prefixes = await ctx.resolve(api.slots.routePrefixes);
			const bounds = await ctx.resolve(self.slots.serverBounds);
			const { clientHeaders: headers } = await webOf(ctx);
			const declared = await ctx.resolve(api.slots.env);
			const boot = await ctx.resolve(self.slots.bootEntries);
			return {
				name: "node",
				async start(serve) {
					const [{ nodeWatchArgs, startServer }, { FIXTURE_PREFIX }] =
						await Promise.all([
							import("@slotform/screens/node"),
							import("@slotform/screens/serve"),
						]);
					const id = basename(serve.dir);
					const worker = `serve-${id}.worker.ts`;
					const server = `serve-${id}.server.ts`;
					const workerPath = join(ctx.cwd, GENERATED_DIR, worker);
					const serverPath = join(ctx.cwd, GENERATED_DIR, server);
					writeFileSync(
						workerPath,
						[
							'import { fixtureControls } from "@slotform/screens/serve";',
							...serve.controls.map(
								(spec, i) => `import c${i} from ${JSON.stringify(spec)};`,
							),
							'import worker from "./worker.ts";',
							`export default fixtureControls(worker${serve.controls.map((_, i) => `, c${i}`).join("")});`,
							"",
						].join("\n"),
					);
					writeFileSync(
						serverPath,
						aggregateServer({
							port: serve.port,
							host: "127.0.0.1",
							origins: [serve.url],
							listeners: {},
							bounds,
							hasWorker: true,
							workerPaths: [...prefixes, FIXTURE_PREFIX],
							staticRoot:
								serve.client === null ? null : relative(ctx.cwd, serve.client),
							clientHeaders: headers,
							hasConsumerServices: consumer !== null,
							services: [
								...entries,
								{
									name: "fixture-sockets",
									imports: [
										{
											source: "@slotform/node/serve",
											named: ["fixtureSockets"],
										},
									],
									expression: { kind: "identifier", name: "fixtureSockets" },
								},
							],
							workerFile: `./${worker}`,
							boot,
							bundle: false,
						}),
					);
					const stop = await startServer(
						serve,
						"node",
						process.execPath,
						[...nodeWatchArgs(serve), join(GENERATED_DIR, server)],
						{ ...ctx.env, ...devEnv(declared, ctx.env) },
					);
					return async () => {
						await stop();
						for (const file of [workerPath, serverPath]) {
							rmSync(file, { force: true });
						}
					};
				},
			};
		}),

		cliSlots.devProcesses.contribute(async (ctx) => {
			if ((await ctx.resolve(self.slots.serverSource)) === null) {
				return undefined;
			}
			const port = await ctx.resolve(self.slots.serverPort);
			const env = devEnv(await ctx.resolve(api.slots.env), ctx.env);
			const entry = `${GENERATED_DIR}/server.ts`;
			const watched = [
				...((await ctx.fileExists("src")) ? ["src"] : []),
				entry,
				...((await ctx.resolve(api.slots.workerSource)) === null
					? []
					: [`${GENERATED_DIR}/worker.ts`]),
				...workspacePackages(ctx.cwd),
			];
			return {
				name: "node",
				command: "node",
				args: [...watched.map((path) => `--watch-path=${path}`), entry],
				defaultPort: port,
				readyPattern: new RegExp(READY_LINE),
				env,
			};
		}),

		api.slots.localOrigins.contribute(async (ctx) => {
			const host = await ctx.resolve(self.slots.serverHost);
			return host !== null && isLocalOrigin(`http://${host}`)
				? "deployed"
				: undefined;
		}),

		api.slots.devTargetOrigins.contribute(async (ctx) => {
			if (ctx.app.origins !== undefined) return undefined;
			const port = await ctx.resolve(self.slots.serverPort);
			return `http://localhost:${port}`;
		}),

		viteSlots.serverProxy.contribute(async (ctx) => {
			const port = await ctx.resolve(self.slots.serverPort);
			const prefixes = await ctx.resolve(api.slots.routePrefixes);
			const target = `http://localhost:${port}`;
			return [
				...prefixes.map((path) => ({ path, target })),
				{ path: "/ws", target, ws: true },
			];
		}),

		screensSlots.handlerModules.contribute(() => "@slotform/node/screens"),

		cliSlots.devWatchers.contribute((ctx: ContributionCtx) => ({
			name: "services",
			paths: "src/server/services/**",
			ignore: ["**/index.ts"],
			debounce: 300,
			async handler(_path: string, type: "add" | "unlink" | "change") {
				if (type === "add" || type === "unlink") {
					await writeOutput(
						ctx.cwd,
						"src/server/services/index.ts",
						generateServiceBarrel(ctx.cwd),
						SOURCE,
					);
					ctx.log.info("Service barrel regenerated");
				}
			},
		})),
	],
});

export type {
	NodeListenerOptions,
	NodeOptions,
	ServiceEntry,
} from "./types.ts";
