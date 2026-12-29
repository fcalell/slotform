import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { api } from "@slotform/api";
import { GENERATED_DIR, plugin, slot, slotsOf } from "@slotform/cli";
import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { SlotformError } from "@slotform/cli/errors";
import { z } from "zod";
import { renderViteConfig } from "./node/codegen.ts";
import { headerKey, mergeClientHeader } from "./node/csp.ts";
import { assertPublicClient } from "./node/privacy.ts";
import {
	type AppPlugin,
	type ServerProxyEntry,
	type ViteOptions,
	viteOptionsSchema,
} from "./types.ts";

const SOURCE = "vite";

const viteManifestSchema = z.object({ bin: z.object({ vite: z.string() }) });

function viteBin(cwd: string): string {
	const consumer = createRequire(join(cwd, "package.json"));
	let manifest: string;
	try {
		manifest = consumer.resolve("vite/package.json");
	} catch (err) {
		if (
			!(err instanceof Error && "code" in err) ||
			err.code !== "MODULE_NOT_FOUND"
		)
			throw err;
		throw new SlotformError(
			"vite is not installed in this app: run `pnpm install` (vite is in its devDependencies), then retry.",
			"VITE_NOT_INSTALLED",
		);
	}
	return join(
		dirname(manifest),
		viteManifestSchema.parse(consumer(manifest)).bin.vite,
	);
}

const configImports = slot.list<TsImportSpec>({
	source: SOURCE,
	name: "configImports",
	sortBy: (a, b) => a.source.localeCompare(b.source),
});

function pluginCallName(expr: TsExpression): string {
	if (expr.kind === "call" && expr.callee.kind === "identifier") {
		return expr.callee.name;
	}
	return "";
}
const pluginCalls = slot.list<TsExpression>({
	source: SOURCE,
	name: "pluginCalls",
	sortBy: (a, b) => pluginCallName(a).localeCompare(pluginCallName(b)),
});

const appPlugins = slot.list<AppPlugin>({
	source: SOURCE,
	name: "appPlugins",
});

const resolveAliases = slot.list<{ find: string; replacement: string }>({
	source: SOURCE,
	name: "resolveAliases",
	uniqueBy: (a) => a.find,
});

const resolveDedupe = slot.list<string>({
	source: SOURCE,
	name: "resolveDedupe",
	sortBy: (a, b) => a.localeCompare(b),
});

const optimizeExclude = slot.list<string>({
	source: SOURCE,
	name: "optimizeExclude",
	sortBy: (a, b) => a.localeCompare(b),
});

const devServerPort = slot.value<number, ViteOptions>({
	source: SOURCE,
	name: "devServerPort",
	seed: (ctx) => {
		return ctx.options.port ?? 3000;
	},
});

const serverProxy = slot.list<ServerProxyEntry>({
	source: SOURCE,
	name: "serverProxy",
	sortBy: (a, b) => a.path.localeCompare(b.path),
	uniqueBy: (e) => e.path,
});

const fsAllow = slot.list<TsExpression>({
	source: SOURCE,
	name: "fsAllow",
});

const watchIgnored = slot.list<string>({
	source: SOURCE,
	name: "watchIgnored",
	sortBy: (a, b) => a.localeCompare(b),
});

const outDir = slot.value<string | null>({
	source: SOURCE,
	name: "outDir",
	seed: () => null,
});

/** How a host should resolve requests for the built web client. */
export type ClientRouting = "client" | "static";

const clientRouting = slot.value<ClientRouting>({
	source: SOURCE,
	name: "clientRouting",
	seed: () => "client",
});

const clientHeaders = slot.map<string>({
	source: SOURCE,
	name: "clientHeaders",
	keyOf: headerKey,
	merge: mergeClientHeader,
});

const viteConfig = slot.derived({
	source: SOURCE,
	name: "viteConfig",
	inputs: {
		configImports,
		pluginCalls,
		appPlugins,
		resolveAliases,
		resolveDedupe,
		optimizeExclude,
		devServerPort,
		outDir,
		serverProxy,
		fsAllow,
		watchIgnored,
		clientHeaders,
	},
	compute: (inp): string | null => {
		if (inp.outDir === null) return null;
		if (
			inp.pluginCalls.length === 0 &&
			inp.configImports.length === 0 &&
			inp.appPlugins.length === 0
		)
			return null;
		const { appPlugins: app, ...values } = inp;
		return renderViteConfig({
			...values,
			outDir: inp.outDir,
			configImports: [
				...inp.configImports,
				...app.flatMap((a) => a.imports),
			].sort((a, b) => a.source.localeCompare(b.source)),
			pluginCalls: [...app.map((a) => a.call), ...inp.pluginCalls],
		});
	},
});

export const vite = plugin("vite", {
	devDependencies: {
		vite: "^8.4.5",
	},
	label: "Vite",

	schema: viteOptionsSchema,

	slots: {
		configImports,
		pluginCalls,
		appPlugins,
		resolveAliases,
		resolveDedupe,
		optimizeExclude,
		devServerPort,
		outDir,
		serverProxy,
		fsAllow,
		watchIgnored,
		clientRouting,
		clientHeaders,
		viteConfig,
	},

	contributes: (self) => [
		self.slots.outDir.contribute(() => "dist/client"),

		cliSlots.packageJsonFields.contribute(() => ({
			imports: { "#/*": "./src/*" },
		})),

		self.slots.clientHeaders.contribute(() => ({
			"Content-Security-Policy": "frame-ancestors 'none'",
			"X-Frame-Options": "DENY",
		})),

		self.slots.configImports.contribute(
			(): TsImportSpec => ({
				source: "@slotform/vite/preset",
				named: [
					"excludedImportsPlugin",
					"generationPlugin",
					"providersPlugin",
					"schemaPlugin",
				],
			}),
		),
		self.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "generationPlugin" },
				args: [],
			}),
		),
		self.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "providersPlugin" },
				args: [],
			}),
		),
		self.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "schemaPlugin" },
				args: [],
			}),
		),
		self.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "excludedImportsPlugin" },
				args: [],
			}),
		),

		slotsOf<typeof api>("api").devCorsOrigins.contribute(async (ctx) => {
			const port = await ctx.resolve(self.slots.devServerPort);
			return `http://localhost:${port}`;
		}),

		emitArtifact(`${GENERATED_DIR}/vite.config.ts`, self.slots.viteConfig),

		cliSlots.artifactFiles.contribute(() => ({
			path: `${GENERATED_DIR}/vite-env.d.ts`,
			content: '/// <reference types="vite/client" />\n',
		})),

		cliSlots.devProcesses.contribute(async (ctx) => {
			const port = await ctx.resolve(self.slots.devServerPort);
			const proxy = await ctx.resolve(self.slots.serverProxy);
			const opts = self.options;
			return {
				name: "vite",
				command: process.execPath,
				args: [
					viteBin(ctx.cwd),
					"dev",
					"--config",
					`${GENERATED_DIR}/vite.config.ts`,
				],
				defaultPort: port,
				readyPattern: /Local:/,
				proxiesTo: [...new Set(proxy.map((entry) => entry.target))],
				restart: opts.restart ?? "never",
				maxRestarts: opts.maxRestarts,
				onExit: (event) => {
					if (!event.portInUse) return undefined;
					const detected = event.detectedPort ?? port;
					ctx.log.error(
						`vite dev: port :${detected} is in use — set \`vite({ port: ... })\` in slotform.config.ts or stop the process holding it.`,
					);
					return undefined;
				},
			};
		}),

		cliSlots.buildSteps.contribute((ctx) => ({
			name: "vite-build",
			phase: "main",
			exec: {
				command: process.execPath,
				args: [
					viteBin(ctx.cwd),
					"build",
					"--config",
					`${GENERATED_DIR}/vite.config.ts`,
				],
			},
		})),

		cliSlots.buildSteps.contribute(async (ctx) => {
			const dir = await ctx.resolve(self.slots.outDir);
			if (dir === null) return undefined;
			const declared = ctx.has("api")
				? await ctx.resolve(slotsOf<typeof api>("api").env)
				: [];
			return {
				name: "client-privacy",
				phase: "post",
				run: async () =>
					assertPublicClient(join(ctx.cwd, dir), declared, ctx.env),
			};
		}),
	],
});

export type { AppPlugin, ServerProxyEntry, ViteOptions } from "./types.ts";
