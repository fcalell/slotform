import { readFile } from "node:fs/promises";
import { posix } from "node:path";
import type { PluginRuntimeEntry } from "@slotform/api";
import { api } from "@slotform/api";
import { type ContributionCtx, plugin, slot, slotsOf } from "@slotform/cli";
import type { TsImportSpec } from "@slotform/cli/ast";
import { cliSlots } from "@slotform/cli/cli-slots";
import { SlotformError } from "@slotform/cli/errors";
import type { node } from "@slotform/node";
import type { screens } from "@slotform/screens";
import { coalesce } from "./node/coalesce.ts";
import { commands } from "./node/commands.ts";
import { d1Contributions } from "./node/d1/deploy.ts";
import { DB_KIT_DIR } from "./node/layout.ts";
import { readSchema } from "./node/schema.ts";
import { dbSettings, onD1, onNode, runtimeOf } from "./node/settings.ts";
import { databaseTooling } from "./node/tooling.ts";
import { type DbSettings, dbOptionsSchema } from "./types.ts";

const SCHEMA_IMPORT: TsImportSpec = {
	source: "../src/schema/index.ts",
	namespace: "schema",
};

const schemaModules = slot.list<string>({
	source: "db",
	name: "schemaModules",
});

const dialect = slot.value<"sqlite" | "postgres">({
	source: "db",
	name: "dialect",
});

const MODULE_HEAD =
	/^(?:import\b[^;]*?["'][^"'\n]+["']|export \* from ["'][^"'\n]+["']);?[ \t]*$/gm;

function withMissingReexports(
	current: string,
	modules: readonly string[],
): string | null {
	const missing = modules.filter(
		(m) => !current.includes(`export * from ${JSON.stringify(m)}`),
	);
	if (missing.length === 0) return null;
	const last = [...current.matchAll(MODULE_HEAD)].at(-1);
	const lines = missing.map((m) => `export * from ${JSON.stringify(m)};`);
	if (last === undefined) return `${lines.join("\n")}\n\n${current}`;
	const at = last.index + last[0].length;
	const gap = last[0].startsWith("import") ? "\n\n" : "\n";
	return `${current.slice(0, at)}${gap}${lines.join("\n")}${current.slice(at)}`;
}

const nodeSlots = slotsOf<typeof node>("node");
const screensSlots = slotsOf<typeof screens>("screens");

const INIT_DIALECTS = [
	{ label: "SQLite (a file)", value: "sqlite" },
	{ label: "PostgreSQL (a server)", value: "postgres" },
] as const;

const TEMPLATES: Record<DbSettings["dialect"], string> = {
	d1: "schema.ts",
	sqlite: "schema.ts",
	postgres: "schema-postgres.ts",
};

export const db = plugin("db", {
	label: "Database",
	schema: dbOptionsSchema,
	requires: ({ dialect }) => [
		"api",
		...(dialect === undefined ? [] : ["node"]),
		{ oneOf: ["cloudflare", "node"] },
	],
	devDependencies: {
		"drizzle-kit": "^0.31.11",
	},
	gitignore: [DB_KIT_DIR],
	guide: [
		{
			page: "database",
			trigger:
				"Changing `src/schema/`, a migration, the seed or a search, or running on PostgreSQL",
		},
		{
			page: "destructive-change",
			trigger: "Dropping or renaming a table, a column or a view",
		},
	],
	slots: {
		schemaModules,
		dialect,
	},
	commands,
	contributes: (self) => {
		const settings = (ctx: ContributionCtx) => dbSettings(self.options, ctx);
		const d1 = async (ctx: ContributionCtx) =>
			onD1(await settings(ctx), "A deploy");
		const tooling = async (ctx: ContributionCtx) =>
			databaseTooling(ctx.cwd, await settings(ctx), ctx.env);
		const refreshes = new Map<string, () => Promise<void>>();
		const localRefresh = (ctx: ContributionCtx): (() => Promise<void>) => {
			const { cwd } = ctx;
			let refresh = refreshes.get(cwd);
			if (!refresh) {
				refresh = coalesce(async () => {
					const database = await tooling(ctx);
					await database.push(async (plan) => {
						throw new SlotformError(
							[
								...plan,
								"Not applied while serving: run `slotform db push` to review this change.",
							].join("\n"),
							"DB_PUSH_UNREVIEWED",
						);
					});
					const plan = await database.planSeed({ prune: false });
					if (plan) await database.executeSeed(plan);
				});
				refreshes.set(cwd, refresh);
			}
			return refresh;
		};
		const migrationsPath = () =>
			posix.normalize(self.options.migrations).replace(/\/$/, "");

		return [
			cliSlots.initPrompts.contribute(() => ({
				plugin: "db",
				ask: async ({ prompt, plugins }) => {
					if (plugins.includes("cloudflare")) return {};
					const dialect = await prompt.select("Database:", [...INIT_DIALECTS], {
						default: "sqlite",
					});
					return dialect === "postgres"
						? {
								dialect,
								urlVar: await prompt.text(
									"Environment variable with its URL:",
									{ default: "DATABASE_URL" },
								),
							}
						: {
								dialect,
								path: await prompt.text("SQLite file path:", {
									default: "./data/app.sqlite",
								}),
							};
				},
			})),
			cliSlots.initScaffolds.contribute(async (ctx) => {
				const template = await readFile(
					ctx.template(TEMPLATES[(await settings(ctx)).dialect]),
					"utf8",
				);
				const modules = await ctx.resolve(self.slots.schemaModules);
				return {
					content: withMissingReexports(template, modules) ?? template,
					target: "src/schema/index.ts",
					plugin: "db",
					amend: (current: string) => withMissingReexports(current, modules),
				};
			}),
			self.slots.dialect.contribute(async (ctx) =>
				(await settings(ctx)).dialect === "postgres" ? "postgres" : "sqlite",
			),
			cliSlots.initDeps.contribute(async (ctx) =>
				(await settings(ctx)).dialect === "postgres"
					? { pg: "^8.23.1" }
					: undefined,
			),
			cliSlots.initDevDeps.contribute(async (ctx) =>
				(await settings(ctx)).dialect === "postgres"
					? { "@types/pg": "^8.23.1" }
					: undefined,
			),
			...d1Contributions(d1, self.options.databaseId),
			api.slots.env.contribute(async (ctx) => {
				const current = await settings(ctx);
				if (current.dialect === "d1") return undefined;

				return onNode(current).env;
			}),
			nodeSlots.services.contribute(async (ctx) => {
				const { service, source } = onNode(await settings(ctx));
				return {
					name: "db",
					imports: [{ source, named: [service] }],
					expression: { kind: "identifier", name: service },
				};
			}),
			nodeSlots.bootEntries.contribute(async (ctx) => {
				const current = await settings(ctx);
				const { boot, bootName, source, envVar } = onNode(current);
				const bundled = "migrations";
				return {
					name: bootName,
					imports: [{ source, named: [boot] }],
					boot: (copied) => ({
						kind: "call",
						callee: { kind: "identifier", name: boot },
						args: [
							{
								kind: "object",
								properties: [
									...envVar,
									{ key: "folder", value: copied(bundled) },
								],
							},
						],
					}),
					copy: [
						{
							from: current.migrations,
							to: bundled,
							only: (path) =>
								path.endsWith(".sql") || path === "meta/_journal.json",
						},
					],
				};
			}),
			api.slots.pluginRuntimes.contribute(
				async (ctx): Promise<PluginRuntimeEntry> => {
					const { source, options } = runtimeOf(await settings(ctx));
					return {
						plugin: "db",
						import: { source, default: "dbRuntime" },
						identifier: "dbRuntime",
						options: {
							...options,
							...((await ctx.fileExists("src/schema"))
								? { schema: { kind: "identifier", name: "schema" } as const }
								: {}),
						},
					};
				},
			),
			api.slots.workerImports.contribute(
				async (ctx): Promise<TsImportSpec | undefined> => {
					const hasSchema = await ctx.fileExists("src/schema");
					return hasSchema ? SCHEMA_IMPORT : undefined;
				},
			),
			api.slots.entities.contribute(async (ctx) => {
				const read = readSchema(ctx.cwd, ctx.env, {
					dialect:
						(await ctx.resolve(self.slots.dialect)) === "postgres"
							? "postgresql"
							: "sqlite",
					snapshot: false,
					owned: await ctx.resolve(self.slots.schemaModules),
				});
				return read && read.entities.length > 0 ? read.entities : undefined;
			}),
			cliSlots.devSetup.contribute((ctx) => {
				const refresh = localRefresh(ctx);
				return {
					name: "db-refresh",
					run: async () => {
						ctx.log.info(
							`Applying schema and seed to ${(await tooling(ctx)).target()}...`,
						);
						await refresh();
						ctx.log.success("Schema and seed applied");
					},
				};
			}),
			cliSlots.devWatchers.contribute((ctx) => {
				const refresh = localRefresh(ctx);
				return {
					name: "schema",
					path: "src/schema",
					onEdit: async () => {
						ctx.log.info("Schema or seed changed, applying...");
						await refresh();
						ctx.log.success("Schema and seed applied");
					},
				};
			}),
			screensSlots.serveSteps.contribute((ctx) => ({
				name: "database",
				run: async (serve) => {
					const database = await tooling(ctx);
					const { env, leaves } = await database.scratch(serve);
					Object.assign(serve.env, env);
					return leaves;
				},
			})),
			cliSlots.lintIgnore.contribute(() => migrationsPath()),
		];
	},
});

export type { DbOptions } from "./types.ts";
