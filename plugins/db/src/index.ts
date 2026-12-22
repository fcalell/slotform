import { readFile } from "node:fs/promises";
import { basename, join, posix } from "node:path";
import type { PluginRuntimeEntry } from "@slotform/api";
import { api } from "@slotform/api";
import {
	APPROVE_FLAG,
	approvePlan,
	type CommandContext,
	type ContributionCtx,
	plugin,
	slot,
	slotsOf,
} from "@slotform/cli";
import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { cliSlots } from "@slotform/cli/cli-slots";
import { SlotformError } from "@slotform/cli/errors";
import type { DeployTarget } from "@slotform/cli/specs";
import type { cloudflare } from "@slotform/cloudflare";
import type { node } from "@slotform/node";
import type { screens } from "@slotform/screens";
import { coalesce } from "./node/coalesce.ts";
import { assertDeployableDatabaseId, createD1Database } from "./node/d1.ts";
import { remotePending } from "./node/d1-history.ts";
import { DB_KIT_DIR, migrationFiles, migrationsDir } from "./node/layout.ts";
import {
	committedDrops,
	formatUnsafeRollout,
	MIGRATION_CHECKS,
} from "./node/migration-safety.ts";
import {
	applyMigrationsLocal,
	applyMigrationsRemote,
	generateMigrations,
	localTarget,
	pushSchemaLocal,
} from "./node/push.ts";
import { resetLocal } from "./node/reset.ts";
import { readSchema } from "./node/schema.ts";
import {
	describeSeedPlan,
	executeSeed,
	planSeed,
	type SeedPlan,
	type SeedStore,
	seedDeletes,
} from "./node/seed.ts";
import { dbSettings } from "./node/settings.ts";
import { migrationStatus } from "./node/status.ts";
import { dbOptionsSchema, type ResolvedDbOptions } from "./types.ts";

const SCHEMA_IMPORT: TsImportSpec = {
	source: "../src/schema/index.ts",
	namespace: "schema",
};

const schemaModules = slot.list<string>({
	source: "db",
	name: "schemaModules",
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

const cloudflareSlots = slotsOf<typeof cloudflare>("cloudflare");
const nodeSlots = slotsOf<typeof node>("node");
const screensSlots = slotsOf<typeof screens>("screens");

function settingsOf(ctx: CommandContext<ResolvedDbOptions>) {
	return dbSettings(ctx.options, {
		has: ctx.project.has,
		resolve: ctx.resolve,
	});
}

const APPLY_DESTRUCTIVE = "Apply this destructive change?";
const WRITE_DESTRUCTIVE = "Write this migration?";

const ENV_FLAG = {
	type: "string" as const,
	description:
		"With --remote: the wrangler environment whose D1 the binding names (default: the top-level one)",
};

function remoteEnvironment(flags: Record<string, unknown>): string | null {
	if (typeof flags.env !== "string") return null;
	if (!flags.remote)
		throw new SlotformError(
			"`--env` applies to `--remote` only.",
			"DB_ENV_LOCAL",
		);
	return flags.env;
}

const d1Only = (command: string): string =>
	`\`slotform db ${command}\` applies only to a database on Cloudflare D1.`;

export const db = plugin("db", {
	label: "Database",

	schema: dbOptionsSchema,

	requires: ["api", { oneOf: ["cloudflare", "node"] }],

	devDependencies: {
		"drizzle-kit": "^0.31.11",
	},
	gitignore: [DB_KIT_DIR],

	guide: [
		{
			page: "change-a-table",
			trigger: "Adding a table or changing a column",
		},
		{
			page: "destructive-change",
			trigger: "Dropping or renaming a table, a column or a view",
		},
		{
			page: "schema",
			trigger:
				"Writing `src/schema/index.ts`, importing any Drizzle piece, or querying through `context.db`",
		},
		{
			page: "fts",
			trigger:
				"Searching text: a search box, a `match` query, or declaring a full-text index",
		},
		{
			page: "seed",
			trigger:
				"Writing `src/schema/seed.ts`, the rows every database starts with",
		},
		{
			page: "commands",
			trigger:
				"Running a `slotform db` command, or a migration, a local database or a deploy step misbehaves",
		},
		{
			page: "migration-safety",
			trigger:
				"`slotform db check` or a deploy refuses a migration, or `slotform db generate` asks about a drop",
		},
		{
			page: "config",
			trigger: "Setting `db()` options, or creating the D1 database",
		},
	],

	slots: {
		schemaModules,
	},

	commands: {
		push: {
			description:
				"Push src/schema to the local database without a migration; a drop is reviewed first",
			options: { approve: APPROVE_FLAG },
			handler: async (ctx, flags) => {
				ctx.log.info(
					`Pushing schema to ${localTarget(ctx.cwd, await settingsOf(ctx), ctx.env)}...`,
				);
				const done = await pushSchemaLocal(
					ctx.cwd,
					await settingsOf(ctx),
					ctx.env,
					(plan) => approvePlan(ctx, plan, flags.approve, APPLY_DESTRUCTIVE),
				);
				if (done) ctx.log.success("Schema pushed");
			},
		},
		generate: {
			description: "Generate migration files from schema diff",
			options: {
				approve: APPROVE_FLAG,
				custom: {
					type: "boolean" as const,
					description:
						"Write an empty migration for hand-written SQL instead of a schema diff",
					default: false,
				},
				name: {
					type: "string" as const,
					description: "The migration's name (with --custom)",
				},
			},
			handler: async (ctx, flags) => {
				const custom = Boolean(flags.custom);
				const name = typeof flags.name === "string" ? flags.name : undefined;
				if (name && !custom) {
					ctx.log.error("`--name` applies to `--custom` only.");
					return;
				}
				const migrations = await generateMigrations(
					ctx.cwd,
					await settingsOf(ctx),
					ctx.env,
					(plan) => approvePlan(ctx, plan, flags.approve, WRITE_DESTRUCTIVE),
					{ custom, name },
				);
				if (migrations === null) {
					ctx.log.info("Nothing generated");
					return;
				}
				if (migrations.length === 0) {
					ctx.log.info("No schema changes detected");
					return;
				}
				for (const m of migrations) {
					ctx.log.info(`Created ${m.name}`);
				}
				ctx.log.success(`Generated ${migrations.length} migration(s)`);
			},
		},
		apply: {
			description: "Apply pending migrations",
			options: {
				remote: {
					type: "boolean" as const,
					description: "Apply to remote D1",
					default: false,
				},
				env: ENV_FLAG,
			},
			handler: async (ctx, flags) => {
				if (flags.remote) {
					const { before, ran } = await applyMigrationsRemote(
						ctx.cwd,
						await settingsOf(ctx),
						ctx.env,
						remoteEnvironment(flags),
					);
					ctx.log.success(
						ran.length === 0
							? `The deployed database already ran all ${before.length} migration(s)`
							: `Applied ${ran.join(", ")} after ${before.length} already run`,
					);
					return;
				}
				ctx.log.info(
					`Applying migrations to ${localTarget(ctx.cwd, await settingsOf(ctx), ctx.env)}...`,
				);
				const run = await applyMigrationsLocal(
					ctx.cwd,
					await settingsOf(ctx),
					ctx.env,
				);
				if (run === null) ctx.log.success("Migrations applied");
				else if (run.ran.length === 0)
					ctx.log.success(
						`Already current: ${run.before.applied.length} migration(s) applied`,
					);
				else ctx.log.success(`Applied ${run.ran.join(", ")}`);
			},
		},
		status: {
			description:
				"Show which migrations the local (or remote D1) database has applied and which are pending",
			options: {
				remote: {
					type: "boolean" as const,
					description: "Read the remote D1",
					default: false,
				},
				env: ENV_FLAG,
			},
			handler: async (ctx, flags) => {
				const status = await migrationStatus(
					ctx.cwd,
					await settingsOf(ctx),
					ctx.env,
					{
						remote: Boolean(flags.remote),
						environment: remoteEnvironment(flags),
					},
				);
				ctx.log.info(status.target);
				for (const line of status.lines) ctx.log.info(line);
				if (status.problem)
					throw new SlotformError(status.problem, "DB_HISTORY");
			},
		},
		reset: {
			description:
				"Delete the local database and everything in it; the next `slotform dev` rebuilds it",
			options: { approve: APPROVE_FLAG },
			handler: async (ctx, flags) => {
				const done = await resetLocal(
					ctx.cwd,
					await settingsOf(ctx),
					ctx.env,
					(plan) => approvePlan(ctx, plan, flags.approve, APPLY_DESTRUCTIVE),
				);
				if (done)
					ctx.log.success(
						"Local database deleted. Run `slotform dev` to recreate.",
					);
			},
		},
		create: {
			description: "Create a Cloudflare D1 database and print its id",
			options: {
				name: {
					type: "string" as const,
					description: "Database name (default: the project directory name)",
				},
			},
			handler: async (ctx, flags) => {
				if (!ctx.project.has("cloudflare")) {
					ctx.log.error(d1Only("create"));
					return;
				}
				const name =
					typeof flags.name === "string" ? flags.name : basename(ctx.cwd);
				ctx.log.info(`Creating D1 database "${name}"...`);
				const result = createD1Database(name, ctx.env);
				if (!result.ok) {
					ctx.log.error(result.error);
					return;
				}
				ctx.log.success(
					result.existed
						? `D1 database "${result.name}" already exists; using it`
						: `Created D1 database "${result.name}"`,
				);
				ctx.log.info(
					`Set it in slotform.config.ts: db({ databaseId: "${result.id}" })`,
				);
			},
		},
		check: {
			description:
				"Check that the migrations are a complete set, match src/schema, keep full-text triggers and apply from nothing",
			handler: async (ctx) => {
				const problems: string[] = [];
				for (const check of MIGRATION_CHECKS) {
					const problem = await check.run(
						ctx.cwd,
						await settingsOf(ctx),
						ctx.env,
					);
					if (problem) {
						ctx.log.error(problem);
						problems.push(check.problem);
					} else {
						ctx.log.success(check.pass);
					}
				}
				if (problems.length > 0) {
					throw new SlotformError(
						`db check failed: ${problems.join(", ")}`,
						"DB_CHECK",
					);
				}
			},
		},
		seed: {
			description:
				"Seed the database from src/schema/seed.ts; with `export const prune = true`, review and delete the rows the seed left",
			options: {
				remote: {
					type: "boolean" as const,
					description: "Seed the remote (deployed) database",
					default: false,
				},
				env: ENV_FLAG,
				approve: APPROVE_FLAG,
			},
			handler: async (ctx, flags) => {
				const environment = remoteEnvironment(flags);
				const store: SeedStore = flags.remote
					? { kind: "remote", environment }
					: { kind: "local" };
				const plan = await planSeed(
					ctx.cwd,
					await settingsOf(ctx),
					ctx.env,
					store,
					{
						prune: true,
					},
				);
				if (plan === null) {
					ctx.log.info("No src/schema/seed.ts found: nothing to seed.");
					return;
				}
				const target = flags.remote
					? `the remote D1 ${ctx.options.binding}${environment ? ` of environment "${environment}"` : ""}`
					: localTarget(ctx.cwd, await settingsOf(ctx), ctx.env);
				const items = describeSeedPlan(plan).map(
					(i) => `  - ${i.label}: ${i.detail}`,
				);
				if (seedDeletes(plan) > 0) {
					const ok = await approvePlan(
						ctx,
						[`Seed ${target}:`, ...items],
						flags.approve,
						APPLY_DESTRUCTIVE,
					);
					if (!ok) return;
				} else {
					ctx.log.info([`Seed ${target}:`, ...items].join("\n"));
				}
				await executeSeed(ctx.cwd, await settingsOf(ctx), ctx.env, store, plan);
				ctx.log.success(`Seeded ${target}`);
			},
		},
	},

	contributes: (self) => {
		const settings = (ctx: ContributionCtx) => dbSettings(self.options, ctx);
		const refreshes = new Map<string, () => Promise<void>>();
		const localRefresh = (ctx: ContributionCtx): (() => Promise<void>) => {
			const { cwd, env } = ctx;
			let refresh = refreshes.get(cwd);
			if (!refresh) {
				refresh = coalesce(async () => {
					await pushSchemaLocal(cwd, await settings(ctx), env, async (plan) => {
						throw new SlotformError(
							[
								...plan,
								"Not applied while serving: run `slotform db push` to review this change.",
							].join("\n"),
							"DB_PUSH_UNREVIEWED",
						);
					});
					const store: SeedStore = { kind: "local" };
					const plan = await planSeed(cwd, await settings(ctx), env, store, {
						prune: false,
					});
					if (plan)
						await executeSeed(cwd, await settings(ctx), env, store, plan);
				});
				refreshes.set(cwd, refresh);
			}
			return refresh;
		};
		const remoteSeeds = new Map<string | null, Promise<SeedPlan | null>>();
		const remoteSeedPlan = (ctx: ContributionCtx, target: DeployTarget) => {
			let plan = remoteSeeds.get(target.environment);
			if (!plan) {
				plan = settings(ctx).then((resolved) =>
					planSeed(
						ctx.cwd,
						resolved,
						ctx.env,
						{ kind: "remote", environment: target.environment },
						{ prune: false },
					),
				);
				remoteSeeds.set(target.environment, plan);
			}
			return plan;
		};
		const migrationsPath = () =>
			posix.normalize(self.options.migrations).replace(/\/$/, "");

		return [
			cliSlots.initPrompts.contribute(() => ({
				plugin: "db",
				ask: async ({ prompt, plugins }) =>
					plugins.includes("cloudflare")
						? {}
						: {
								path: await prompt.text("SQLite file path:", {
									default: self.options.path,
								}),
							},
			})),

			cliSlots.initPrompts.contribute(() => ({
				plugin: "db",
				joins: ["cloudflare"],
				ask: async ({ prompt, plugins }) =>
					plugins.includes("cloudflare")
						? {
								databaseId: await prompt.text("D1 database ID:", {
									default: self.options.databaseId,
								}),
							}
						: {},
			})),

			cliSlots.initScaffolds.contribute(async (ctx) => {
				const template = await readFile(ctx.template("schema.ts"), "utf8");
				const modules = await ctx.resolve(self.slots.schemaModules);
				return {
					content: withMissingReexports(template, modules) ?? template,
					target: "src/schema/index.ts",
					plugin: "db",
					amend: (current: string) => withMissingReexports(current, modules),
				};
			}),

			cloudflareSlots.bindings.contribute(() => ({
				kind: "d1",
				binding: self.options.binding,
				databaseName: self.options.databaseId,
				databaseId: self.options.databaseId,
				migrationsDir: self.options.migrations,
			})),

			api.slots.env.contribute((ctx) =>
				ctx.has("node")
					? { name: self.options.fileVar, devDefault: self.options.path }
					: undefined,
			),

			nodeSlots.services.contribute(() => ({
				name: "db",
				imports: [
					{
						source: "@slotform/db/runtime/sqlite",
						named: ["sqliteClients"],
					},
				],
				expression: { kind: "identifier", name: "sqliteClients" },
			})),

			nodeSlots.bootEntries.contribute(() => {
				const bundled = "migrations";
				return {
					name: "db-migrate",
					imports: [
						{
							source: "@slotform/db/runtime/sqlite",
							named: ["migrateSqlite"],
						},
					],
					boot: (copied) => ({
						kind: "call",
						callee: { kind: "identifier", name: "migrateSqlite" },
						args: [
							{
								kind: "object",
								properties: [
									{
										key: "fileVar",
										value: { kind: "string", value: self.options.fileVar },
									},
									{
										key: "folder",
										value: copied(bundled),
									},
								],
							},
						],
					}),
					copy: [
						{
							from: self.options.migrations,
							to: bundled,
							only: (path) =>
								path.endsWith(".sql") || path === "meta/_journal.json",
						},
					],
				};
			}),

			api.slots.pluginRuntimes.contribute(
				async (ctx): Promise<PluginRuntimeEntry> => {
					const hasSchema = await ctx.fileExists("src/schema");
					const schema: Record<string, TsExpression> = hasSchema
						? { schema: { kind: "identifier", name: "schema" } }
						: {};
					if (ctx.has("node")) {
						return {
							plugin: "db",
							import: {
								source: "@slotform/db/runtime/sqlite",
								default: "dbRuntime",
							},
							identifier: "dbRuntime",
							options: {
								fileVar: { kind: "string", value: self.options.fileVar },
								...schema,
							},
						};
					}
					return {
						plugin: "db",
						import: {
							source: "@slotform/db/runtime",
							default: "dbRuntime",
						},
						identifier: "dbRuntime",
						options: {
							binding: {
								kind: "string",
								value: self.options.binding,
							},
							...schema,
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
							`Applying schema and seed to ${localTarget(ctx.cwd, await settings(ctx), ctx.env)}...`,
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
					paths: "src/schema/**",
					debounce: 300,
					handler: async () => {
						ctx.log.info("Schema or seed changed, applying...");
						await refresh();
						ctx.log.success("Schema and seed applied");
					},
				};
			}),

			screensSlots.serveSteps.contribute((ctx) => ({
				name: "database",
				run: async (serve) => {
					if (
						migrationFiles(migrationsDir(ctx.cwd, self.options)).length === 0
					) {
						throw new Error(
							"No migrations to build the scratch database from: run `slotform db generate`.",
						);
					}
					let scratch = serve.state;
					if (ctx.has("node")) {
						scratch = join(serve.dir, "database.sqlite");
						serve.env[self.options.fileVar] = scratch;
					}
					await applyMigrationsLocal(
						ctx.cwd,
						await settings(ctx),
						ctx.env,
						scratch,
					);
					const store: SeedStore = { kind: "scratch", scratch };
					const plan = await planSeed(
						ctx.cwd,
						await settings(ctx),
						ctx.env,
						store,
						{
							prune: true,
						},
					);
					if (plan)
						await executeSeed(
							ctx.cwd,
							await settings(ctx),
							ctx.env,
							store,
							plan,
						);
				},
			})),

			...[
				cliSlots.deployChecks.contribute((ctx) =>
					ctx.has("cloudflare")
						? {
								plugin: "db",
								review: async (target) => {
									if (target.environment === null)
										assertDeployableDatabaseId(self.options.databaseId);
									return undefined;
								},
							}
						: undefined,
				),

				...MIGRATION_CHECKS.map((check) =>
					cliSlots.deployChecks.contribute((ctx) =>
						ctx.has("cloudflare")
							? {
									plugin: "db",
									review: async () => {
										const problem = await check.run(
											ctx.cwd,
											await settings(ctx),
											ctx.env,
										);
										if (problem) throw new SlotformError(problem, check.code);
										return undefined;
									},
								}
							: undefined,
					),
				),

				cliSlots.deployChecks.contribute((ctx) =>
					ctx.has("cloudflare")
						? {
								plugin: "db",
								review: async (target) => {
									const current = await settings(ctx);
									const { applied, pending } = remotePending(
										ctx.cwd,
										current,
										migrationsDir(ctx.cwd, self.options),
										target.environment,
										ctx.env,
									);
									if (pending.length === 0) return undefined;
									const unsafe = formatUnsafeRollout(
										ctx.cwd,
										current,
										applied.length,
									);
									if (unsafe)
										throw new SlotformError(unsafe, "DB_UNSAFE_ROLLOUT");
									const drops = committedDrops(ctx.cwd, current);
									return {
										description: `The deployed database has run ${applied.length} migration(s); these ${pending.length} apply before the worker deploys`,
										items: pending.map((name) => ({
											label: name,
											detail: drops.get(`${name}.sql`)?.join("; "),
										})),
									};
								},
							}
						: undefined,
				),

				cliSlots.deploySteps.contribute((ctx) =>
					ctx.has("cloudflare")
						? {
								name: "Database migrations",
								phase: "pre",
								run: async (target) => {
									await applyMigrationsRemote(
										ctx.cwd,
										await settings(ctx),
										ctx.env,
										target.environment,
									);
								},
							}
						: undefined,
				),

				cliSlots.deployChecks.contribute((ctx) =>
					ctx.has("cloudflare")
						? {
								plugin: "db",
								review: async (target) => {
									const plan = await remoteSeedPlan(ctx, target);
									if (plan === null || plan.tables.length === 0)
										return undefined;
									return {
										description:
											"Database seed upserts these tables and keeps every other row (`slotform db seed --remote` reviews a prune)",
										items: describeSeedPlan(plan),
									};
								},
							}
						: undefined,
				),

				cliSlots.deploySteps.contribute(async (ctx) => {
					if (
						!ctx.has("cloudflare") ||
						!(await ctx.fileExists("src/schema/seed.ts"))
					)
						return undefined;
					return {
						name: "Database seed",
						phase: "pre",
						run: async (target) => {
							const plan = await remoteSeedPlan(ctx, target);
							if (plan)
								await executeSeed(
									ctx.cwd,
									await settings(ctx),
									ctx.env,
									{ kind: "remote", environment: target.environment },
									plan,
								);
						},
					};
				}),
			],

			cliSlots.lintIgnore.contribute(() => migrationsPath()),
		];
	},
});

export type { DbOptions } from "./types.ts";
