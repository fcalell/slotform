import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, posix } from "node:path";
import type { api } from "@slotform/api";
import type { ContributionCtx } from "@slotform/cli";
import {
	APPROVE_FLAG,
	approvePlan,
	GENERATED_DIR,
	plugin,
	slot,
	slotsOf,
} from "@slotform/cli";
import type {
	ProviderSpec,
	ScaffoldSpec,
	TsImportSpec,
} from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { SlotformError } from "@slotform/cli/errors";
import { writeOutput } from "@slotform/cli/outputs";
import type { GeneratedFile } from "@slotform/cli/specs";
import { z } from "zod";
import {
	aggregateEntry,
	aggregateExpoConfig,
	aggregateMetroConfig,
	GENERATED_LINE,
} from "./node/codegen.ts";
import { easProfile, publicConfig } from "./node/eas.ts";
import {
	type AppIdentity,
	appIdentity,
	derivedIdentity,
	IDENTITY_FILE,
	identityScaffold,
} from "./node/identity.ts";
import {
	hasNotFoundRoute,
	NOT_FOUND_FILE,
	notFoundRouteSource,
} from "./node/not-found.ts";
import {
	easPlatform,
	NATIVE_PLATFORMS,
	nativePlatform,
} from "./node/platform.ts";
import { buildRoutesDts } from "./node/routes.ts";
import {
	type ExpoConfigPlugin,
	type ExpoOptions,
	expoOptionsSchema,
	type MetroRequireSpec,
	type MetroWrapperSpec,
} from "./types.ts";

const SOURCE = "expo";

const DEFAULT_PORT = 8081;
const EAS_CLI_FLOOR = "27.10.0";
const DEFAULT_APP_DIR = "src/app";
const EAS_BUILD = {
	development: {
		developmentClient: true,
		distribution: "internal",
		channel: "development",
		environment: "development",
	},
	preview: {
		distribution: "internal",
		channel: "preview",
		environment: "preview",
	},
	production: {
		autoIncrement: true,
		channel: "production",
		environment: "production",
	},
};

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

const ENTRY_ARTIFACT = `${GENERATED_DIR}/entry.tsx`;
const NATIVE_ARTIFACT = `${GENERATED_DIR}/native.ts`;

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

const nativeModules = slot.list<string>({
	source: SOURCE,
	name: "nativeModules",
	sortBy: (a, b) => a.localeCompare(b),
	uniqueBy: (m) => m,
});

function shipsConfigPlugin(cwd: string, name: string): boolean {
	try {
		createRequire(join(cwd, "package.json")).resolve(`${name}/app.plugin.js`);
		return true;
	} catch (error) {
		const code = (error as { code?: unknown }).code;
		if (code === "MODULE_NOT_FOUND" || code === "ERR_PACKAGE_PATH_NOT_EXPORTED")
			return false;
		throw error;
	}
}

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

const metroConfig = slot.derived({
	source: SOURCE,
	name: "metroConfig",
	inputs: { requires: metroConfigImports, wrappers: metroPluginCalls },
	compute: (inp): string | null =>
		aggregateMetroConfig({ requires: inp.requires, wrappers: inp.wrappers }),
});

const identity = slot.derived({
	source: SOURCE,
	name: "identity",
	compute: (_inp, ctx): Promise<AppIdentity> => appIdentity(ctx),
});

const expoConfig = slot.derived({
	source: SOURCE,
	name: "expoConfig",
	inputs: { plugins: expoConfigPlugins, pagesDir: routesPagesDir, identity },
	compute: (inp): string =>
		aggregateExpoConfig({
			identity: inp.identity,
			plugins:
				inp.pagesDir === null
					? inp.plugins
					: [{ name: "expo-router" }, ...inp.plugins],
		}),
});

const apiSlots = slotsOf<typeof api>("api");

const nativeSource = slot.value<string | null>({
	source: SOURCE,
	name: "nativeSource",
	seed: async (ctx) => {
		if (!ctx.has("api")) return null;
		const inp = {
			identity: await ctx.resolve(identity),
			prefix: await ctx.resolve(apiSlots.rpcPrefix),
			targets: await ctx.resolve(apiSlots.devTargetOrigins),
			routerTypes: await ctx.resolve(apiSlots.routerTypes),
		};
		if (inp.targets.length > 1) {
			throw new Error(
				`expo: the app has more than one server target in dev (${inp.targets.join(", ")}), so the phone's default server is ambiguous.`,
			);
		}
		const fallback = inp.targets[0];
		return [
			`${GENERATED_LINE}`,
			'import { createDestinations, type Destination } from "@slotform/expo/client";',
			"",
			`export type { AppRouter } from ${JSON.stringify(`./${posix.relative(GENERATED_DIR, inp.routerTypes).replace(/\.ts$/, "")}`)};`,
			"",
			`export const scheme = ${JSON.stringify(inp.identity.scheme)};`,
			"",
			fallback === undefined
				? [
						"const origin = process.env.EXPO_PUBLIC_API_URL;",
						"if (!origin) {",
						'\tthrow new Error("Set EXPO_PUBLIC_API_URL to the origin of the server the app talks to.");',
						"}",
					].join("\n")
				: `const origin = process.env.EXPO_PUBLIC_API_URL ?? ${JSON.stringify(fallback)};`,
			"",
			"export const destinations = createDestinations(origin);",
			"",
			"export function rpcUrl(destination: Destination): string {",
			`\treturn \`\${destination.origin}${inp.prefix}\`;`,
			"}",
			"",
			"export function authStoragePrefix(destination: Destination): string {",
			`\treturn \`\${scheme}.\${destination.key}\`;`,
			"}",
			"",
		].join("\n");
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
				"Calling the API from the phone, switching its server, or editing `src/lib/api.ts` or `EXPO_PUBLIC_API_URL`",
		},
		{
			page: "native-auth",
			trigger: "Signing in on the phone, or editing `src/lib/auth.ts`",
		},
		{
			page: "version-gate",
			trigger:
				"Shipping an API change that old phone builds cannot handle (`api({ minNativeBuild })`), or the update wall",
		},
	],

	slots: {
		metroConfigImports,
		metroPluginCalls,
		expoConfigPlugins,
		nativeModules,
		providers,
		entryImports,
		devServerPort,
		routesPagesDir,
		notFoundRoute,
		notFoundFile,
		metroConfig,
		identity,
		expoConfig,
		nativeSource,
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
			description:
				"Generate native ios/ + android/ projects (expo prebuild); --clean deletes them first, after review",
			options: {
				clean: {
					type: "boolean",
					description:
						"Delete the existing native directories first (reviewed before it runs)",
					default: false,
				},
				platform: {
					type: "string",
					description: "Restrict to a single platform (ios | android)",
				},
				approve: APPROVE_FLAG,
			},
			handler: async (ctx, flags) => {
				const platforms =
					flags.platform === undefined
						? NATIVE_PLATFORMS
						: [nativePlatform(flags.platform)];
				const args = ["expo", "prebuild"];
				if (flags.platform !== undefined) {
					args.push("--platform", nativePlatform(flags.platform));
				}
				if (flags.clean) {
					args.push("--clean");
					const existing = platforms.filter((p) =>
						existsSync(join(ctx.cwd, p)),
					);
					if (existing.length > 0) {
						const id = await ctx.resolve(identity);
						const ok = await approvePlan(
							ctx,
							[
								`Delete and regenerate the native projects of ${id.slug} in ${ctx.cwd}:`,
								...existing.map(
									(p) =>
										`  - ${p}/ (${p === "android" ? `package ${id.androidPackage}` : `bundle ${id.bundleIdentifier}`}): every change made in it is lost`,
								),
							],
							flags.approve,
							"Delete these native directories?",
						);
						if (!ok) return;
					}
				}
				const { ok } = runInherit(args, ctx.cwd, ctx.env);
				if (!ok) throw new Error("expo prebuild failed");
			},
		},
		build: {
			description:
				"Create a native build with EAS Build (eas build) from a build profile of eas.json",
			options: {
				profile: {
					type: "string",
					description: "The build profile of eas.json to build",
				},
				platform: {
					type: "string",
					description: "Target platform (ios | android | all)",
					default: "all",
				},
			},
			handler: async (ctx, flags) => {
				const profile = easProfile(ctx.cwd, flags.profile);
				const platform = easPlatform(flags.platform);
				const { ok } = runInherit(
					["eas", "build", "--profile", profile.name, "--platform", platform],
					ctx.cwd,
					ctx.env,
				);
				if (!ok) throw new Error("eas build failed");
			},
		},
		update: {
			description:
				"Publish an OTA update (eas update) to the builds of one eas.json profile, after review",
			options: {
				profile: {
					type: "string",
					description:
						"The build profile of eas.json whose builds receive the update: its channel and environment",
				},
				platform: {
					type: "string",
					description: "Target platform (ios | android | all)",
					default: "all",
				},
				message: {
					type: "string",
					description: "Update message",
				},
				approve: APPROVE_FLAG,
			},
			handler: async (ctx, flags) => {
				const profile = easProfile(ctx.cwd, flags.profile);
				if (profile.channel === null || profile.environment === null) {
					throw new SlotformError(
						`Build profile "${profile.name}" in eas.json names no ${profile.channel === null ? "channel" : "environment"}, so no update can target its builds. Set its \`channel\` and \`environment\`, then rebuild.`,
						"EAS_PROFILE",
					);
				}
				const platform = easPlatform(flags.platform);
				const config = publicConfig(ctx.cwd, ctx.env);
				const message =
					typeof flags.message === "string" ? flags.message : null;
				const ok = await approvePlan(
					ctx,
					[
						`Publish an EAS update of ${config.owner ? `@${config.owner}/` : ""}${config.slug} (project ${config.projectId ?? "not linked to EAS"}):`,
						`  - builds of profile ${profile.name}: channel ${profile.channel}, environment ${profile.environment}`,
						`  - platform: ${platform}`,
						`  - runtime version: ${config.runtimeVersion}`,
						`  - message: ${message ?? "(none)"}`,
					],
					flags.approve,
					"Publish this update?",
				);
				if (!ok) return;
				const args = [
					"eas",
					"update",
					"--channel",
					profile.channel,
					"--environment",
					profile.environment,
					"--platform",
					platform,
				];
				if (message !== null) args.push("--message", message);
				const done = runInherit(args, ctx.cwd, ctx.env);
				if (!done.ok) throw new Error("eas update failed");
			},
		},
	},

	contributes: (self) => [
		apiSlots.nativeScheme.contribute(
			async (ctx) => (await ctx.resolve(self.slots.identity)).scheme,
		),

		apiSlots.devCorsOrigins.contribute(async (ctx) => {
			const port = await ctx.resolve(self.slots.devServerPort);
			return `http://localhost:${port}`;
		}),

		emitArtifact(`${GENERATED_DIR}/metro.config.cjs`, self.slots.metroConfig),
		emitArtifact(`${GENERATED_DIR}/app.config.cjs`, self.slots.expoConfig),
		emitArtifact(ENTRY_ARTIFACT, self.slots.entrySource),
		emitArtifact(NATIVE_ARTIFACT, self.slots.nativeSource),
		emitArtifact(ROUTES_ARTIFACT, self.slots.routesDtsSource),

		cliSlots.artifactFiles.contribute(
			async (ctx) => (await ctx.resolve(self.slots.notFoundFile)) ?? undefined,
		),

		cliSlots.devWatchers.contribute(async (ctx) => {
			const pagesDir = await ctx.resolve(self.slots.routesPagesDir);
			if (pagesDir === null) return undefined;
			return {
				name: "phone-routes",
				paths: `${pagesDir}/**`,
				debounce: 300,
				async handler(_path, type) {
					if (type === "change") return;
					await writeOutput(
						ctx.cwd,
						ROUTES_ARTIFACT,
						buildRoutesDts(ctx.cwd, pagesDir),
						SOURCE,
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
		self.slots.expoConfigPlugins.contribute(async (ctx) =>
			(await ctx.resolve(self.slots.nativeModules))
				.filter((name) => shipsConfigPlugin(ctx.cwd, name))
				.map((name) => ({ name })),
		),
		cliSlots.initDeps.contribute(async (ctx) => {
			const modules = await ctx.resolve(self.slots.nativeModules);
			return modules.length > 0 ? sdkVersions(modules) : undefined;
		}),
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
		cliSlots.initScaffolds.contribute(
			(ctx): ScaffoldSpec => ({
				content: identityScaffold(derivedIdentity(ctx.app)),
				target: IDENTITY_FILE,
				plugin: SOURCE,
			}),
		),
		self.slots.providers.contribute((ctx): ProviderSpec | undefined =>
			ctx.has("api")
				? {
						imports: [
							{ source: "@slotform/expo/client", named: ["DestinationRoot"] },
							{ source: "./native", named: ["destinations"] },
						],
						wrap: {
							identifier: "DestinationRoot",
							props: [
								{
									name: "destinations",
									value: { kind: "identifier", name: "destinations" },
								},
							],
						},
						order: -1,
					}
				: undefined,
		),
		cliSlots.initScaffolds.contribute((ctx) =>
			ctx.scaffold("babel.config.cjs.template", "babel.config.cjs"),
		),
		cliSlots.initScaffolds.contribute(
			(): ScaffoldSpec => ({
				content: `${JSON.stringify(
					{
						cli: { version: `>= ${EAS_CLI_FLOOR}`, appVersionSource: "remote" },
						build: EAS_BUILD,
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
			ctx.has("query")
				? ctx.scaffold("lib-api.ts", "src/lib/api.ts")
				: undefined,
		),
	],
});

export type { ExpoOptions } from "./types.ts";
