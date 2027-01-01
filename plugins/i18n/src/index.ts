import { execFileSync } from "node:child_process";
import {
	createCompilationErrorMessage,
	createCompiledCatalog,
	getCatalogs,
} from "@lingui/cli/api";
import { getConfig, makeConfig } from "@lingui/conf";
import { GENERATED_DIR, plugin, slotsOf } from "@slotform/cli";
import { cliSlots } from "@slotform/cli/cli-slots";
import type { AppPlugin, vite } from "@slotform/vite";
import { z } from "zod";
import { checkDisplayText } from "./display-text.ts";
import { reachedFrom } from "./reached.ts";

const VERSION = "6.13.0";
const CONFIG = `${GENERATED_DIR}/lingui.config.mjs`;
const viteSlots = slotsOf<typeof vite>("vite");
const locale = z.string().refine((value) => {
	try {
		return Intl.getCanonicalLocales(value)[0] === value;
	} catch {
		return false;
	}
}, "Use a canonical locale tag, such as it or en-GB.");
const options = z
	.object({
		sourceLocale: locale.default("en"),
		locales: z.array(locale).readonly().optional(),
		adopting: z.boolean().default(false),
		sources: z.array(z.string()).readonly().default([]),
	})
	.transform(({ sourceLocale, locales = [sourceLocale], ...rest }) => ({
		...rest,
		sourceLocale,
		locales: [...locales],
	}))
	.refine(
		({ sourceLocale, locales }) => locales.includes(sourceLocale),
		"Include the source locale in locales.",
	)
	.refine(
		({ locales }) => new Set(locales).size === locales.length,
		"List each locale once.",
	);

const EXTRACT_FLAGS = ["--clean", "--overwrite"];

function lingui(args: string[]) {
	execFileSync("pnpm", ["exec", "lingui", ...args, "--config", CONFIG], {
		stdio: "inherit",
	});
}

async function checkSynced() {
	lingui(["check", "sync", ...EXTRACT_FLAGS, "--verbose"]);
}

async function checkCatalogs() {
	await checkSynced();
	lingui(["check", "missing", "--mode", "catalog", "--verbose"]);
	const catalogs = await getCatalogs(getConfig({ configPath: CONFIG }));
	checkDisplayText(new Set(catalogs.flatMap((catalog) => catalog.sourcePaths)));
}

/** Extract Lingui messages and compile catalogs for each configured runtime. */
export const i18n = plugin("i18n", {
	label: "Translations",
	schema: options,
	guide: [
		{
			page: "translations",
			trigger:
				"Adding languages, translating messages, or formatting user-facing values",
		},
	],
	dependencies: { "@lingui/core": VERSION },
	devDependencies: { "@lingui/cli": VERSION },
	commands: {
		extract: {
			description: "Update translation catalogs from source messages",
			async handler(ctx) {
				await ctx.generate();
				lingui(["extract", ...EXTRACT_FLAGS]);
				await ctx.generate();
			},
		},
		check: {
			description:
				"Check for untranslated display text, stale catalogs and missing translations",
			async handler(ctx) {
				await ctx.generate();
				await checkCatalogs();
			},
		},
	},
	contributes: (self) => [
		cliSlots.initDeps.contribute((ctx) =>
			ctx.has("react") ? { "@lingui/react": VERSION } : undefined,
		),
		cliSlots.initDevDeps.contribute((ctx) =>
			ctx.has("vite") ? { "@lingui/vite-plugin": VERSION } : undefined,
		),
		cliSlots.initScaffolds.contribute((ctx) =>
			ctx.has("vite")
				? {
						plugin: "i18n",
						target: "src/lingui.d.ts",
						content:
							'declare module "*.po" {\n\texport const messages: import("@lingui/core").Messages;\n}\n',
					}
				: undefined,
		),
		viteSlots.appPlugins.contribute(
			(): AppPlugin => ({
				imports: [{ source: "@lingui/vite-plugin", named: ["lingui"] }],
				call: {
					kind: "call",
					callee: { kind: "identifier", name: "lingui" },
					args: [
						{
							kind: "object",
							properties: [
								{ key: "configPath", value: { kind: "string", value: CONFIG } },
								{
									key: "macroTransform",
									value: { kind: "boolean", value: true },
								},
								{
									key: "failOnCompileError",
									value: { kind: "boolean", value: true },
								},
							],
						},
					],
				},
			}),
		),
		viteSlots.resolveDedupe.contribute((ctx) =>
			ctx.has("react") ? ["@lingui/core", "@lingui/react"] : ["@lingui/core"],
		),
		cliSlots.artifactFiles.contribute(async (ctx) => {
			const web = ctx.has("vite");
			const server = ctx.has("node") || ctx.has("cloudflare") || !web;
			const catalogs = [];
			const rooted = (path: string) => `<rootDir>/${path}`;
			if (web)
				catalogs.push({
					path: "<rootDir>/src/locales/{locale}/messages",
					include: [
						"<rootDir>/src/app",
						"<rootDir>/src/shared",
						...reachedFrom(ctx.cwd, "src/app").map(rooted),
					],
				});
			const backend = {
				path: "<rootDir>/src/server/locales/{locale}/messages",
				include: [
					"<rootDir>/src",
					...reachedFrom(ctx.cwd, "src", web ? "src/app" : undefined).map(
						rooted,
					),
					...self.options.sources.map(rooted),
				],
				...(web && { exclude: ["<rootDir>/src/app"] }),
			};
			if (server) catalogs.push(backend);
			const { sourceLocale, locales } = self.options;
			const files = [
				{
					path: CONFIG,
					content: `import { resolve } from "node:path";\nexport default { rootDir: resolve(import.meta.dirname, ".."), ...${JSON.stringify({ sourceLocale, locales, catalogs }, null, "\t")} };\n`,
				},
			];
			if (!server) return files;
			const config = makeConfig({
				sourceLocale,
				locales,
				rootDir: ctx.cwd,
				catalogs: [backend],
			});
			const [catalog] = await getCatalogs(config);
			if (!catalog) throw new Error("Missing server catalog.");
			for (const language of locales) {
				const { messages } = await catalog.getTranslations(language, config);
				const { source, errors } = createCompiledCatalog(language, messages, {
					namespace: "ts",
					outputPrefix: "",
				});
				if (errors.length)
					throw new Error(createCompilationErrorMessage(language, errors));
				files.push({
					path: `${GENERATED_DIR}/locales/${language}/messages.ts`,
					content: source,
				});
			}
			return files;
		}),
		cliSlots.buildSteps.contribute(() => ({
			name: "translations",
			phase: "pre",
			run: self.options.adopting ? checkSynced : checkCatalogs,
		})),
	],
});
