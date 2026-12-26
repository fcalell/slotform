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
	type NodeOptionsResolved,
	nodeOptionsSchema,
	type ServerListen,
	type ServiceEntry,
} from "./types.ts";

const SOURCE = "node";

const serverListen = slot.value<ServerListen | null, NodeOptionsResolved>({
	source: SOURCE,
	name: "serverListen",
	seed: ({ options }) => {
		if (options.listen === false) return null;
		const { port, host = null, listeners, bounds } = options;
		const { body, streamed, frame } = bounds;
		return { port, host, listeners, body, streamed, frame };
	},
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

const serverDrain = slot.value<number, NodeOptionsResolved>({
	source: SOURCE,
	name: "serverDrain",
	seed: (ctx) => ctx.options.bounds.drain,
});

const hostPackages = slot.list<string>({
	source: SOURCE,
	name: "hostPackages",
});

const bootEntries = slot.list<BootEntry>({
	source: SOURCE,
	name: "bootEntries",
	sortBy: (a, b) => a.name.localeCompare(b.name),
	uniqueBy: (e) => e.name,
});

const serverInputs = {
	listen: serverListen,
	drain: serverDrain,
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
	const http = inp.listen && {
		...inp.listen,
		origins: inp.origins,
		workerPaths: hasWorker ? inp.prefixes : [],
		...web,
	};
	if (
		!hasWorker &&
		!hasConsumerServices &&
		inp.entries.length === 0 &&
		(http?.staticRoot ?? null) === null
	) {
		return null;
	}
	return {
		http,
		drain: inp.drain,
		hasWorker,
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
				"Running or shipping the Node server, or adding a service, a WebSocket channel, a mounted route or a worker thread",
		},
	],

	slots: {
		serverListen,
		serverDrain,
		services,
		consumerServices,
		bootEntries,
		hostPackages,
		serviceBarrelSource,
		serverSource,
		serverBundleSource,
	},

	contributes: (self) => [
		self.slots.hostPackages.contribute(() => self.options.hostPackages),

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
			const provided = await ctx.resolve(self.slots.hostPackages);
			return {
				name: "node-bundle",
				phase: "post" as const,
				async run() {
					const entry = join(ctx.cwd, GENERATED_DIR, "server.bundle.ts");
					writeFileSync(entry, source);
					const outDir = join(ctx.cwd, bundleDir(staticRoot));
					const { native, bins, host } = await bundleServer({
						cwd: ctx.cwd,
						entry,
						outDir,
						copies,
						hostPackages: provided,
					});
					const kept = Object.keys(native);
					ctx.log.success(
						`Bundled the server into ${outDir.slice(ctx.cwd.length + 1)}/server.mjs` +
							(kept.length > 0 ? ` (native: ${kept.join(", ")})` : "") +
							(host.length > 0 ? `, from the host: ${host.join(", ")}` : "") +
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
			const listen = await ctx.resolve(self.slots.serverListen);
			if (
				listen === null ||
				(await ctx.resolve(api.slots.workerSource)) === null
			)
				return undefined;
			const entries = await ctx.resolve(self.slots.services);
			const consumer = await ctx.resolve(self.slots.consumerServices);
			const prefixes = await ctx.resolve(api.slots.routePrefixes);
			const drain = await ctx.resolve(self.slots.serverDrain);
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
							http: {
								...listen,
								port: serve.port,
								host: "127.0.0.1",
								origins: [serve.url],
								listeners: {},
								workerPaths: [...prefixes, FIXTURE_PREFIX],
								staticRoot:
									serve.client === null
										? null
										: relative(ctx.cwd, serve.client),
								clientHeaders: headers,
							},
							drain,
							hasWorker: true,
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
			const listen = await ctx.resolve(self.slots.serverListen);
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
				...(listen && { defaultPort: listen.port }),
				readyPattern: new RegExp(READY_LINE),
				env,
			};
		}),

		api.slots.localOrigins.contribute(async (ctx) => {
			const listen = await ctx.resolve(self.slots.serverListen);
			return listen?.host && isLocalOrigin(`http://${listen.host}`)
				? "deployed"
				: undefined;
		}),

		api.slots.devTargetOrigins.contribute(async (ctx) => {
			if (ctx.app.origins !== undefined) return undefined;
			const listen = await ctx.resolve(self.slots.serverListen);
			return listen === null ? undefined : `http://localhost:${listen.port}`;
		}),

		viteSlots.serverProxy.contribute(async (ctx) => {
			const listen = await ctx.resolve(self.slots.serverListen);
			if (listen === null) return undefined;
			const prefixes = await ctx.resolve(api.slots.routePrefixes);
			const target = `http://localhost:${listen.port}`;
			return [
				...prefixes.map((path) => ({ path, target })),
				{ path: "/ws", target, ws: true },
			];
		}),

		screensSlots.handlerModules.contribute(() => "@slotform/node/screens"),

		cliSlots.devWatchers.contribute(() => ({
			name: "services",
			path: "src/server/services",
		})),
	],
});

export type {
	NodeListenerOptions,
	NodeOptions,
	ServerListen,
	ServiceEntry,
} from "./types.ts";
