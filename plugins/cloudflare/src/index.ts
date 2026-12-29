import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { api } from "@slotform/api";
import type { EnvSpec } from "@slotform/api/types";
import {
	type ContributionCtx,
	GENERATED_DIR,
	plugin,
	type Slot,
	slot,
	slotsOf,
} from "@slotform/cli";
import type { TsTypeRef } from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { SlotformError } from "@slotform/cli/errors";
import type { screens } from "@slotform/screens";
import type { vite } from "@slotform/vite";
import {
	aggregateDevVars,
	aggregateWrangler,
	customMain,
	escapeDevVarValue,
	sanitizeWranglerName,
	unboundIn,
	wranglerEnvironments,
} from "./node/codegen.ts";
import { assertEnvName, declaresDevVar } from "./node/dev-vars.ts";
import { builtWorkerReadiness } from "./node/readiness.ts";
import {
	type CloudflareOptions,
	type CodegenWranglerPayload,
	cloudflareOptionsSchema,
	type ServeConfig,
	type WorkerHandlers,
	type WranglerBindingSpec,
} from "./types.ts";

const SOURCE = "cloudflare";

const DEFAULT_COMPATIBILITY_DATE = "2025-01-01";

const WRANGLER_DEV_PORT = 8787;
const DEV_ORIGIN = `http://localhost:${WRANGLER_DEV_PORT}`;

const WRANGLER_CONFIG = `${GENERATED_DIR}/wrangler.toml`;
const WORKER_TYPES = `${GENERATED_DIR}/worker-configuration.d.ts`;
const DEV_VARS = `${GENERATED_DIR}/dev.vars`;

const LOCAL_PERSIST = ".wrangler/state";

const localState = slot.value<string>({
	source: SOURCE,
	name: "localState",
	seed: () => LOCAL_PERSIST,
});

const bindings = slot.list<WranglerBindingSpec>({
	source: SOURCE,
	name: "bindings",
});

const compatibilityFlags = slot.list<string>({
	source: SOURCE,
	name: "compatibilityFlags",
});

const compatibilityDate = slot.value<string>({
	source: SOURCE,
	name: "compatibilityDate",
	seed: () => DEFAULT_COMPATIBILITY_DATE,
});

const apiSlots = slotsOf<typeof api>("api");

interface Served {
	env: EnvSpec[];
	routePrefixes: string[];
	worker: WorkerHandlers | null;
}

const served = slot.value<Served>({
	source: SOURCE,
	name: "served",
	seed: async (ctx) => {
		if (!ctx.has("api")) return { env: [], routePrefixes: [], worker: null };
		const [env, routePrefixes, workerSource] = await Promise.all([
			ctx.resolve(apiSlots.env),
			ctx.resolve(apiSlots.routePrefixes),
			ctx.resolve(apiSlots.workerSource),
		]);
		return {
			env,
			routePrefixes,
			worker:
				workerSource === null
					? null
					: {
							queue: (await ctx.resolve(apiSlots.queueHandler)) !== null,
							scheduled:
								(await ctx.resolve(apiSlots.scheduledHandler)) !== null,
						},
		};
	},
});

const wranglerInputs = {
	bindings,
	compatibilityDate,
	compatibilityFlags,
	served,
};

type WranglerInputs = {
	[K in keyof typeof wranglerInputs]: (typeof wranglerInputs)[K] extends Slot<
		infer T
	>
		? T
		: never;
};

const viteSlots = slotsOf<typeof vite>("vite");
const screensSlots = slotsOf<typeof screens>("screens");

async function clientOf(
	ctx: ContributionCtx,
): Promise<CodegenWranglerPayload["client"]> {
	if (!ctx.has("vite")) return null;
	const directory = await ctx.resolve(viteSlots.outDir);
	if (directory === null) return null;
	return { directory, routing: await ctx.resolve(viteSlots.clientRouting) };
}

async function consumerWrangler(ctx: ContributionCtx): Promise<string | null> {
	return (await ctx.fileExists("wrangler.toml"))
		? ctx.readFile("wrangler.toml")
		: null;
}

function renderWrangler(
	inp: WranglerInputs,
	ctx: ContributionCtx<CloudflareOptions>,
	consumer: string | null,
	client: CodegenWranglerPayload["client"],
	serve?: ServeConfig,
): string {
	return aggregateWrangler({
		consumerWrangler: consumer,
		payload: {
			bindings: inp.bindings,
			secrets: inp.served.env,
			compatibilityDate: inp.compatibilityDate,
			compatibilityFlags: inp.compatibilityFlags,
			client,
			customDomain:
				!serve && ctx.options?.customDomain ? ctx.app.domain : undefined,
			routePrefixes: inp.served.routePrefixes,
			worker: inp.served.worker,
			serve,
		},
		name: ctx.app.name,
		log: ctx.log,
	});
}

const wranglerToml = slot.derived({
	source: SOURCE,
	name: "wranglerToml",
	inputs: wranglerInputs,
	compute: async (inp, ctx: ContributionCtx<CloudflareOptions>) =>
		renderWrangler(inp, ctx, await consumerWrangler(ctx), await clientOf(ctx)),
});

const serveWranglerToml = slot.derived({
	source: SOURCE,
	name: "serveWranglerToml",
	inputs: wranglerInputs,
	compute: async (inp, ctx: ContributionCtx<CloudflareOptions>) => {
		const consumer = await consumerWrangler(ctx);
		const client = await clientOf(ctx);
		return (serve: ServeConfig) =>
			renderWrangler(inp, ctx, consumer, client, serve);
	},
});

async function wranglerConfigArgs(ctx: ContributionCtx): Promise<string[]> {
	const tsconfig = await ctx.resolve(cliSlots.workerTsconfig);
	return ["--config", WRANGLER_CONFIG, "--tsconfig", join(ctx.cwd, tsconfig)];
}

const SLOTFORM_DEV_LINE =
	"# SLOTFORM_DEV marks local dev; never set in production.\nSLOTFORM_DEV=1\n";

async function devVars(
	ctx: ContributionCtx,
): Promise<{ content: string; missing: string[] }> {
	const { env } = await ctx.resolve(served);
	for (const e of env) assertEnvName(e.name);
	const existing = (await ctx.fileExists(".dev.vars"))
		? await ctx.readFile(".dev.vars")
		: "";
	const declared = (name: string) => declaresDevVar(existing, name);
	const absent = env.filter((e) => !declared(e.name));
	const defaults = aggregateDevVars(absent) ?? "";
	const separator = existing === "" || existing.endsWith("\n") ? "" : "\n";
	return {
		content: `${existing}${defaults ? separator : ""}${defaults}`,
		missing: absent.map((e) => e.name),
	};
}

export const cloudflare = plugin("cloudflare", {
	label: "Cloudflare",

	schema: cloudflareOptionsSchema,

	devDependencies: {
		wrangler: "^4.177.0",
	},
	gitignore: [".wrangler", ".dev.vars"],

	guide: [
		{
			page: "deploy",
			trigger:
				"Deploying to Cloudflare, or editing the root `wrangler.toml` or `.dev.vars`",
		},
	],

	slots: {
		bindings,
		localState,
		compatibilityDate,
		compatibilityFlags,
		wranglerToml,
		serveWranglerToml,
	},

	contributes: (self) => [
		emitArtifact(WRANGLER_CONFIG, self.slots.wranglerToml),

		self.slots.compatibilityFlags.contribute(() => "enable_request_signal"),

		self.slots.bindings.contribute(async (ctx) => {
			if ((await ctx.resolve(served)).routePrefixes.length === 0) {
				return undefined;
			}
			return {
				kind: "rate_limiter" as const,
				binding: "RATE_LIMITER_RPC",
				simple: { limit: 1000, period: 60 },
			};
		}),

		self.slots.bindings.contribute(async (ctx) => {
			if ((await ctx.resolve(served)).worker?.queue !== true) return undefined;
			return {
				kind: "queue" as const,
				binding: "QUEUE",
				queue: sanitizeWranglerName(ctx.app.name),
				consumer: { maxBatchSize: 10, maxBatchTimeout: 5, maxRetries: 3 },
			};
		}),

		cliSlots.initScaffolds.contribute(async (ctx) => {
			const content = aggregateDevVars((await ctx.resolve(served)).env);
			if (content === null) return undefined;
			return {
				target: ".dev.vars",
				content,
				plugin: SOURCE,
			};
		}),

		cliSlots.artifactFiles.contribute(async (ctx) => {
			const { content, missing } = await devVars(ctx);
			if (missing.length > 0 && (await ctx.fileExists(".dev.vars"))) {
				ctx.log.warn(
					`.dev.vars does not set ${missing.join(", ")}; the dev server uses their declared defaults until you add them.`,
				);
			}
			return {
				path: DEV_VARS,
				content: `# Generated mirror of ../.dev.vars with declared defaults — edit that file, then re-run slotform generate.\n${content}`,
			};
		}),

		apiSlots.envType.contribute(
			(): TsTypeRef => ({ kind: "reference", name: "Env" }),
		),

		apiSlots.devTargetOrigins.contribute((ctx) =>
			ctx.app.origins !== undefined ? undefined : DEV_ORIGIN,
		),

		viteSlots.serverProxy.contribute(async (ctx) => {
			const { routePrefixes } = await ctx.resolve(served);
			return routePrefixes.map((path) => ({ path, target: DEV_ORIGIN }));
		}),

		viteSlots.watchIgnored.contribute(() => "**/.wrangler/**"),

		cliSlots.devProcesses.contribute(async (ctx) =>
			(await ctx.resolve(served)).worker === null
				? undefined
				: {
						name: "wrangler",
						command: "npx",
						args: [
							"wrangler",
							"dev",
							...(await wranglerConfigArgs(ctx)),
							"--port",
							String(WRANGLER_DEV_PORT),
							"--persist-to",
							LOCAL_PERSIST,
							"--env-file",
							join(ctx.cwd, DEV_VARS),
							"--var",
							"SLOTFORM_DEV:1",
						],
						defaultPort: WRANGLER_DEV_PORT,
						readyPattern: /Ready on/,
					},
		),

		screensSlots.serveTargets.contribute(async (ctx) => {
			if ((await ctx.resolve(served)).worker === null) return undefined;
			const render = await ctx.resolve(self.slots.serveWranglerToml);
			const require = createRequire(join(ctx.cwd, "package.json"));
			const controls = require.resolve("@slotform/screens/serve");
			const named = await ctx.resolve(screensSlots.serveControls);
			const extra = named.map((spec) => require.resolve(spec));
			const declared = (await ctx.resolve(served)).env;
			const devValues = `${SLOTFORM_DEV_LINE}${aggregateDevVars(declared) ?? ""}`;
			const main = customMain(await consumerWrangler(ctx));
			const entry = join(ctx.cwd, GENERATED_DIR, main ?? "worker.ts");
			const tsconfig = join(
				ctx.cwd,
				await ctx.resolve(cliSlots.workerTsconfig),
			);
			return {
				name: "cloudflare",
				async start(serve) {
					const wrapper = join(serve.dir, "worker.ts");
					writeFileSync(
						wrapper,
						[
							`import { fixtureControls } from ${JSON.stringify(controls)};`,
							...extra.map(
								(path, i) => `import c${i} from ${JSON.stringify(path)};`,
							),
							`import worker from ${JSON.stringify(entry)};`,
							`export default fixtureControls(worker${extra.map((_, i) => `, c${i}`).join("")});`,
							"",
						].join("\n"),
					);
					const config = join(serve.dir, "wrangler.toml");
					writeFileSync(
						config,
						render({ main: wrapper, clientDir: serve.client }),
					);
					const overrides = Object.entries(serve.env)
						.map(([name, value]) => `${name}=${escapeDevVarValue(value)}`)
						.join("\n");
					writeFileSync(
						join(serve.dir, ".dev.vars"),
						`${devValues}\n${overrides}\n`,
					);
					const { startServer } = await import("@slotform/screens/node");
					return startServer(
						serve,
						"wrangler",
						"npx",
						[
							"wrangler",
							"dev",
							"--config",
							config,
							"--tsconfig",
							tsconfig,
							"--ip",
							"127.0.0.1",
							"--port",
							String(serve.port),
							"--persist-to",
							serve.state,
						],
						ctx.env,
					);
				},
			};
		}),

		apiSlots.builtWorkerReadiness.contribute(async (ctx) => {
			if ((await ctx.resolve(served)).worker === null) return undefined;
			const tsconfig = await ctx.resolve(cliSlots.workerTsconfig);
			return () =>
				builtWorkerReadiness({
					cwd: ctx.cwd,
					config: WRANGLER_CONFIG,
					tsconfig,
					env: ctx.env,
				});
		}),

		cliSlots.deployChecks.contribute(async (ctx) => {
			const wrangler = await ctx.resolve(self.slots.wranglerToml);
			const declared = wranglerEnvironments(wrangler);
			return {
				plugin: "cloudflare",
				review: async (target) => {
					if (target.environment === null) {
						if (!self.options?.customDomain) return undefined;
						return {
							description: "Attach the app domain to the production deployment",
							items: [{ label: ctx.app.domain }],
						};
					}
					if (declared.includes(target.environment)) {
						const unbound = unboundIn(wrangler, target.environment);
						if (unbound.length === 0) return undefined;
						throw new SlotformError(
							`[env.${target.environment}] binds no ${unbound.join(", ")}, so nothing deploys: an environment inherits no store from the top level, and its Worker would run without them. Bind each under [[env.${target.environment}.*]] with that environment's own id.`,
							"CLOUDFLARE_UNBOUND_ENVIRONMENT",
						);
					}
					throw new SlotformError(
						`wrangler.toml declares no [env.${target.environment}], so nothing deploys: wrangler would fall back to the production worker and its resources. Declare the environment${declared.length > 0 ? ` or deploy one of: ${declared.join(", ")}` : ""}.`,
						"CLOUDFLARE_UNKNOWN_ENVIRONMENT",
					);
				},
			};
		}),

		cliSlots.deploySteps.contribute(async (ctx) => {
			const config = await wranglerConfigArgs(ctx);
			return {
				name: "Worker",
				phase: "main" as const,
				async run(target) {
					const args = ["wrangler", "deploy", ...config];
					if (target.environment !== null)
						args.push("--env", target.environment);
					const result = spawnSync("npx", args, {
						cwd: ctx.cwd,
						stdio: "inherit",
						env: ctx.env,
					});
					if (result.error || result.status !== 0) {
						throw new Error(
							`wrangler deploy failed${result.error ? `: ${result.error.message}` : ` with code ${result.status}`}`,
						);
					}
				},
			};
		}),

		cliSlots.buildSteps.contribute(async (ctx) => {
			const client = await clientOf(ctx);
			if (client === null) return undefined;
			const headers = await ctx.resolve(viteSlots.clientHeaders);
			const names = Object.keys(headers).sort();
			if (names.length === 0) return undefined;
			return {
				name: "client-headers",
				phase: "post" as const,
				run: async () => {
					const file = join(ctx.cwd, client.directory, "_headers");
					if (existsSync(file)) {
						throw new Error(
							"public/_headers is refused: Slotform writes the web client's _headers from vite's clientHeaders slot, and Cloudflare joins a header two rules set. Remove public/_headers.",
						);
					}
					const rules = names.map((n) => `  ${n}: ${headers[n]}`).join("\n");
					writeFileSync(file, `/*\n${rules}\n`);
				},
			};
		}),

		cliSlots.postWrite.contribute((ctx) => async () => {
			const client = await clientOf(ctx);
			if (client !== null) {
				mkdirSync(join(ctx.cwd, client.directory), { recursive: true });
			}
			return [];
		}),

		cliSlots.postWrite.contribute((ctx) => async () => {
			const result = spawnSync(
				"npx",
				["wrangler", "types", WORKER_TYPES, "-c", WRANGLER_CONFIG],
				{ cwd: ctx.cwd, stdio: "pipe", env: ctx.env },
			);
			if (result.error) {
				const err = result.error;
				const hint =
					"code" in err && err.code === "ENOENT"
						? "npx not found on PATH; install Node.js or wrangler and re-run `slotform generate`."
						: err.message;
				throw new Error(`wrangler types could not run: ${hint}`);
			}
			if (result.status !== 0) {
				const stderr = result.stderr?.toString().trim() ?? "";
				throw new Error(
					`wrangler types failed${stderr ? `: ${stderr}` : ""}. ` +
						`Run \`pnpm exec wrangler types ${WORKER_TYPES} -c ${WRANGLER_CONFIG}\` manually to see the full error.`,
				);
			}
			return [
				{
					path: WORKER_TYPES,
					content: readFileSync(join(ctx.cwd, WORKER_TYPES), "utf8"),
					rewritten: true,
				},
			];
		}),
	],
});

export type { WranglerBindingSpec } from "./types.ts";
