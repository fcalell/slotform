import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { api } from "@slotform/api";
import type { ContributionCtx } from "@slotform/cli";
import { GENERATED_DIR, plugin, slot } from "@slotform/cli";
import type {
	MiddlewareSpec,
	ProviderSpec,
	ScaffoldSpec,
	TsImportSpec,
} from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import type { GeneratedFile } from "@slotform/cli/specs";
import { cloudflare } from "@slotform/cloudflare";
import { z } from "zod";
import {
	aggregateEntry,
	aggregateExpoConfig,
	aggregateMetroConfig,
} from "./node/codegen.ts";
import {
	appSlug,
	buildBundleId,
	deepLinkScheme,
	versionGateDataset,
} from "./node/names.ts";
import {
	hasNotFoundRoute,
	NOT_FOUND_FILE,
	notFoundRouteSource,
} from "./node/not-found.ts";
import { buildRoutesDts } from "./node/routes.ts";
import {
	type ExpoConfigPlugin,
	type ExpoOptions,
	expoOptionsSchema,
	type MetroRequireSpec,
	type MetroWrapperSpec,
} from "./types.ts";
import { VERSION_GATE_METRICS_BINDING } from "./version-gate-shared.ts";

const SOURCE = "expo";

const DEFAULT_PORT = 8081;
const DEFAULT_APP_DIR = "src/app";
const EAS_CLI_FLOOR = "27.10.0";
const DEFAULT_EAS_BUILD = {
	development: { developmentClient: true, distribution: "internal" },
	preview: { distribution: "internal" },
	production: { autoIncrement: true },
};
const DEFAULT_EAS_PROFILES = Object.keys(DEFAULT_EAS_BUILD);
const DEFAULT_UPDATE_CHANNEL = "production";

const require = createRequire(import.meta.url);
const expoVersion = z
	.object({ version: z.string() })
	.parse(require("expo/package.json")).version;
const sdkModules = z
	.record(z.string(), z.string())
	.parse(require("expo/bundledNativeModules.json"));

/** The installed Expo SDK's version of each module in `names`. */
export function sdkVersions(names: readonly string[]): Record<string, string> {
	return Object.fromEntries(
		names.map((name) => {
			const version = sdkModules[name];
			if (!version) {
				throw new Error(`Expo ${expoVersion} names no version for ${name}.`);
			}
			return [name, version];
		}),
	);
}

function versionGateFloors(
	minNativeBuild: { ios?: number; android?: number } | undefined,
): { ios: number; android: number } | undefined {
	const ios = minNativeBuild?.ios ?? 0;
	const android = minNativeBuild?.android ?? 0;
	if (!minNativeBuild || (ios === 0 && android === 0)) return undefined;
	return { ios, android };
}

const ENTRY_ARTIFACT = `${GENERATED_DIR}/entry.tsx`;

const EXPO_ENV_ARTIFACT = `${GENERATED_DIR}/expo-env.d.ts`;
const ROUTES_ARTIFACT = `${GENERATED_DIR}/routes.d.ts`;
const EXPO_ENV_DTS = '/// <reference types="expo/types" />\n';

const metroConfigImports = slot.list<MetroRequireSpec>({
	source: SOURCE,
	name: "metroConfigImports",
});

const metroPluginCalls = slot.list<MetroWrapperSpec>({
	source: SOURCE,
	name: "metroPluginCalls",
	uniqueBy: (w) => w.callee,
});

const expoConfigPlugins = slot.list<ExpoConfigPlugin>({
	source: SOURCE,
	name: "expoConfigPlugins",
	sortBy: (a, b) => a.name.localeCompare(b.name),
	uniqueBy: (p) => p.name,
});

const providers = slot.list<ProviderSpec>({
	source: SOURCE,
	name: "providers",
	sortBy: (a, b) => a.order - b.order,
	uniqueBy: (p) => String(p.order),
});

const entryImports = slot.list<TsImportSpec>({
	source: SOURCE,
	name: "entryImports",
	sortBy: (a, b) => a.source.localeCompare(b.source),
});

const devServerPort = slot.value<number, ExpoOptions>({
	source: SOURCE,
	name: "devServerPort",
	seed: (ctx) => {
		const opts = ctx.options;
		return opts.port ?? DEFAULT_PORT;
	},
});

const routesPagesDir = slot.derived({
	source: SOURCE,
	name: "routesPagesDir",
	compute: (_inputs, ctx: ContributionCtx<ExpoOptions>): string | null => {
		const { routes } = ctx.options;
		return routes === false ? null : (routes?.appDir ?? DEFAULT_APP_DIR);
	},
});

const notFoundRoute = slot.value<string | null>({
	source: SOURCE,
	name: "notFoundRoute",
	override: true,
	seed: () => null,
});

const notFoundFile = slot.derived({
	source: SOURCE,
	name: "notFoundFile",
	inputs: { module: notFoundRoute, pagesDir: routesPagesDir },
	compute: (inp, ctx): GeneratedFile | null => {
		if (inp.module === null || inp.pagesDir === null) return null;
		if (hasNotFoundRoute(ctx.cwd, inp.pagesDir)) return null;
		return {
			path: `${inp.pagesDir}/${NOT_FOUND_FILE}`,
			content: notFoundRouteSource(inp.module),
		};
	},
});

const easBuildProfiles = slot.value<string[], ExpoOptions>({
	source: SOURCE,
	name: "easBuildProfiles",
	seed: (ctx) => {
		const opts = ctx.options;
		return opts.easProfiles ?? DEFAULT_EAS_PROFILES;
	},
});

const easUpdateChannel = slot.value<string, ExpoOptions>({
	source: SOURCE,
	name: "easUpdateChannel",
	seed: (ctx) => {
		const opts = ctx.options;
		return opts.updateChannel ?? DEFAULT_UPDATE_CHANNEL;
	},
});

const metroConfig = slot.derived({
	source: SOURCE,
	name: "metroConfig",
	inputs: { requires: metroConfigImports, wrappers: metroPluginCalls },
	compute: (inp): string | null =>
		aggregateMetroConfig({ requires: inp.requires, wrappers: inp.wrappers }),
});

const expoConfig = slot.derived({
	source: SOURCE,
	name: "expoConfig",
	inputs: { plugins: expoConfigPlugins, pagesDir: routesPagesDir },
	compute: (inp, ctx: ContributionCtx<ExpoOptions>): string | null => {
		const slug = appSlug(ctx.app.name);
		const routesEnabled = inp.pagesDir !== null;
		const bundleId = buildBundleId(ctx.app.domain, slug);
		const basePlugins: ExpoConfigPlugin[] = routesEnabled
			? [{ name: "expo-router" }, ...inp.plugins]
			: inp.plugins;
		return aggregateExpoConfig({
			name: ctx.app.name,
			slug,
			scheme: deepLinkScheme(ctx),
			bundleIdentifier: bundleId,
			androidPackage: bundleId,
			appStoreId: ctx.options.appStoreId,
			plugins: basePlugins,
		});
	},
});

const entrySource = slot.derived({
	source: SOURCE,
	name: "entrySource",
	inputs: { imports: entryImports, providers, pagesDir: routesPagesDir },
	compute: (inp): string | null =>
		aggregateEntry({
			imports: inp.imports,
			providers: inp.providers,
			appContextPath: inp.pagesDir === null ? null : `../${inp.pagesDir}`,
		}),
});

const routesDtsSource = slot.derived({
	source: SOURCE,
	name: "routesDtsSource",
	inputs: { pagesDir: routesPagesDir },
	compute: (inp, ctx): string | null =>
		inp.pagesDir === null ? null : buildRoutesDts(ctx.cwd, inp.pagesDir),
});

interface RunResult {
	ok: boolean;
}

function runInherit(
	args: string[],
	cwd: string,
	env: NodeJS.ProcessEnv,
): RunResult {
	const result = spawnSync("npx", args, { cwd, stdio: "inherit", env });
	return { ok: !result.error && result.status === 0 };
}

export const expo = plugin("expo", {
	label: "Expo",

	schema: expoOptionsSchema,

	dependencies: {
		expo: `~${expoVersion}`,
		...sdkVersions([
			"expo-router",
			"react-native-screens",
			"react",
			"react-dom",
			"react-native",
			"expo-application",
			"expo-system-ui",
			"expo-status-bar",
		]),
	},
	devDependencies: {
		"eas-cli": `^${EAS_CLI_FLOOR}`,
		"@types/react": "^19.3.0",
		"babel-plugin-react-compiler": "^1.0.0",
	},
	gitignore: [".expo", "ios", "android"],

	guide: [
		{ page: "add-a-phone-screen", trigger: "Adding a screen to the phone app" },
		{
			page: "routes",
			trigger:
				"Writing a route file under `src/app`, the root layout, or navigating on the phone",
		},
		{
			page: "options",
			trigger:
				"Changing `expo()` options, adding a native module, or touching `app.config.ts`, `metro.config.js` or `babel.config.cjs`",
		},
		{
			page: "builds",
			trigger:
				"Running the phone app, editing `eas.json`, or building or updating it with EAS",
		},
		{
			page: "phone-render",
			trigger:
				"Rendering the phone app on an emulator to judge a screen, or rebuilding it after a native change",
		},
		{
			page: "phone-capture",
			trigger:
				"Capturing, measuring or holding a phone screen's states on the emulator",
		},
		{
			page: "api-client",
			trigger:
				"Calling the API from the phone, or editing `src/lib/api.ts` or `EXPO_PUBLIC_API_URL`",
		},
		{
			page: "native-auth",
			trigger: "Signing in on the phone, or editing `src/lib/auth.ts`",
		},
		{
			page: "version-gate",
			trigger:
				"Shipping an API change that old phone builds cannot handle (`minNativeBuild`), or the update wall",
		},
	],

	slots: {
		metroConfigImports,
		metroPluginCalls,
		expoConfigPlugins,
		providers,
		entryImports,
		devServerPort,
		routesPagesDir,
		notFoundRoute,
		notFoundFile,
		easBuildProfiles,
		easUpdateChannel,
		metroConfig,
		expoConfig,
		entrySource,
		routesDtsSource,
	},

	commands: {
		dev: {
			description: "Start the Metro dev server (expo start)",
			options: {
				clear: {
					type: "boolean",
					description: "Clear the Metro bundler cache before starting",
					default: false,
				},
			},
			handler: async (ctx, flags) => {
				const port = await ctx.resolve(devServerPort);
				const args = ["expo", "start", "--port", String(port)];
				if (flags.clear) args.push("--clear");
				const { ok } = runInherit(args, ctx.cwd, {
					...ctx.env,
					EXPO_NO_TYPESCRIPT_SETUP: "1",
				});
				if (!ok) throw new Error("expo start failed");
			},
		},
		prebuild: {
			description: "Generate native ios/ + android/ projects (expo prebuild)",
			options: {
				clean: {
					type: "boolean",
					description: "Delete existing native directories first",
					default: false,
				},
				platform: {
					type: "string",
					description: "Restrict to a single platform (ios | android)",
				},
			},
			handler: async (ctx, flags) => {
				const args = ["expo", "prebuild"];
				if (flags.clean) args.push("--clean");
				if (typeof flags.platform === "string") {
					args.push("--platform", flags.platform);
				}
				const { ok } = runInherit(args, ctx.cwd, ctx.env);
				if (!ok) throw new Error("expo prebuild failed");
			},
		},
		build: {
			description: "Create a native build with EAS Build (eas build)",
			options: {
				profile: {
					type: "string",
					description: "EAS build profile (defaults to the first configured)",
				},
				platform: {
					type: "string",
					description: "Target platform (ios | android | all)",
					default: "all",
				},
			},
			handler: async (ctx, flags) => {
				const profiles = await ctx.resolve(easBuildProfiles);
				const profile =
					typeof flags.profile === "string" ? flags.profile : profiles[0];
				if (!profile || !profiles.includes(profile)) {
					throw new Error(
						`Unknown EAS build profile "${profile}". Configured profiles: ${profiles.join(", ")}.`,
					);
				}
				const platform =
					typeof flags.platform === "string" ? flags.platform : "all";
				const { ok } = runInherit(
					["eas", "build", "--profile", profile, "--platform", platform],
					ctx.cwd,
					ctx.env,
				);
				if (!ok) throw new Error("eas build failed");
			},
		},
		update: {
			description: "Publish an OTA update with EAS Update (eas update)",
			options: {
				channel: {
					type: "string",
					description:
						"EAS Update channel (defaults to the configured channel)",
				},
				message: {
					type: "string",
					description: "Update message",
				},
			},
			handler: async (ctx, flags) => {
				const defaultChannel = await ctx.resolve(easUpdateChannel);
				const channel =
					typeof flags.channel === "string" ? flags.channel : defaultChannel;
				const args = ["eas", "update", "--channel", channel];
				if (typeof flags.message === "string") {
					args.push("--message", flags.message);
				}
				const { ok } = runInherit(args, ctx.cwd, ctx.env);
				if (!ok) throw new Error("eas update failed");
			},
		},
	},

	contributes: (self) => [
		api.slots.nativeScheme.contribute(() => deepLinkScheme(self)),

		api.slots.devCorsOrigins.contribute(async (ctx) => {
			if (ctx.app.origins !== undefined) return undefined;
			const port = await ctx.resolve(self.slots.devServerPort);
			return `http://localhost:${port}`;
		}),

		api.slots.middlewareEntries.contribute(
			async (ctx): Promise<MiddlewareSpec | undefined> => {
				const floors = versionGateFloors(self.options.minNativeBuild);
				if (!floors) return undefined;
				const { ios, android } = floors;
				const prefixes = await ctx.resolve(api.slots.routePrefixes);
				return {
					imports: [
						{
							source: "@slotform/expo/version-gate",
							named: ["versionGate"],
						},
					],
					call: {
						kind: "call",
						callee: { kind: "identifier", name: "versionGate" },
						args: [
							{
								kind: "object",
								properties: [
									{ key: "ios", value: { kind: "number", value: ios } },
									{
										key: "android",
										value: { kind: "number", value: android },
									},
									{
										key: "prefixes",
										value: {
											kind: "array",
											items: prefixes.map((prefix) => ({
												kind: "string" as const,
												value: prefix,
											})),
										},
									},
								],
							},
						],
					},
					phase: "after-cors",
					order: 0,
				};
			},
		),

		cloudflare.slots.bindings.contribute((ctx) => {
			if (!versionGateFloors(self.options.minNativeBuild)) return undefined;
			return {
				kind: "analytics_engine",
				binding: VERSION_GATE_METRICS_BINDING,
				dataset: versionGateDataset(ctx.app.name),
			};
		}),

		emitArtifact(`${GENERATED_DIR}/metro.config.cjs`, self.slots.metroConfig),
		emitArtifact(`${GENERATED_DIR}/app.config.cjs`, self.slots.expoConfig),
		emitArtifact(ENTRY_ARTIFACT, self.slots.entrySource),
		emitArtifact(ROUTES_ARTIFACT, self.slots.routesDtsSource),

		cliSlots.artifactFiles.contribute(
			async (ctx) => (await ctx.resolve(self.slots.notFoundFile)) ?? undefined,
		),

		cliSlots.devWatchers.contribute(async (ctx) => {
			const pagesDir = await ctx.resolve(self.slots.routesPagesDir);
			if (pagesDir === null) return undefined;
			return {
				name: "routes",
				paths: `${pagesDir}/**`,
				debounce: 300,
				handler(_path, type) {
					if (type === "change") return;
					writeFileSync(
						join(ctx.cwd, ROUTES_ARTIFACT),
						buildRoutesDts(ctx.cwd, pagesDir),
					);
				},
			};
		}),

		self.slots.expoConfigPlugins.contribute(() =>
			(self.options.configPlugins ?? []).map((p) => ({
				name: p.name,
				options: p.options,
			})),
		),
		cliSlots.initDeps.contribute(() => {
			const deps: Record<string, string> = {};
			for (const p of self.options.configPlugins ?? []) {
				if (p.dependencies) Object.assign(deps, p.dependencies);
			}
			return Object.keys(deps).length > 0 ? deps : undefined;
		}),

		cliSlots.artifactFiles.contribute(() => ({
			path: EXPO_ENV_ARTIFACT,
			content: EXPO_ENV_DTS,
		})),

		cliSlots.packageJsonFields.contribute(async (ctx) => {
			const pagesDir = await ctx.resolve(self.slots.routesPagesDir);
			if (pagesDir === null) return undefined;
			return { main: ENTRY_ARTIFACT };
		}),

		cliSlots.initScaffolds.contribute((ctx) =>
			ctx.scaffold("metro.config.js.template", "metro.config.js"),
		),
		cliSlots.initScaffolds.contribute((ctx) =>
			ctx.scaffold("app.config.ts.template", "app.config.ts"),
		),
		cliSlots.initScaffolds.contribute((ctx) =>
			ctx.scaffold("babel.config.cjs.template", "babel.config.cjs"),
		),
		cliSlots.initScaffolds.contribute(
			(): ScaffoldSpec => ({
				content: `${JSON.stringify(
					{
						cli: { version: `>= ${EAS_CLI_FLOOR}`, appVersionSource: "remote" },
						build: DEFAULT_EAS_BUILD,
						submit: { production: {} },
					},
					null,
					"\t",
				)}\n`,
				target: "eas.json",
				plugin: SOURCE,
			}),
		),

		cliSlots.initScaffolds.contribute((ctx) =>
			ctx.scaffold("lib-api.ts", "src/lib/api.ts"),
		),

		cliSlots.removeFiles.contribute(() => [
			"metro.config.js",
			"app.config.ts",
			"babel.config.cjs",
			"eas.json",
			"src/lib/api.ts",
		]),
	],
});

export type { ExpoOptions } from "./types.ts";
