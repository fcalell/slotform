import { readFile } from "node:fs/promises";
import { basename, posix } from "node:path";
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
import { DB_KIT_DIR, migrationsDir } from "./node/layout.ts";
import {
	committedDrops,
	formatUnsafeRollout,
	migrationChecks,
} from "./node/migration-safety.ts";
import { applyMigrationsRemote } from "./node/push.ts";
import { readSchema } from "./node/schema.ts";
import { describeSeedPlan, type SeedPlan, seedDeletes } from "./node/seed.ts";
import { executeSeed, planSeed } from "./node/seed-sqlite.ts";
import { dbSettings } from "./node/settings.ts";
import { migrationStatus } from "./node/status.ts";
import { type DatabaseTooling, databaseTooling } from "./node/tooling.ts";
import {
	type D1Settings,
	type DbSettings,
	dbOptionsSchema,
	type ResolvedDbOptions,
} from "./types.ts";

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

const cloudflareSlots = slotsOf<typeof cloudflare>("cloudflare");
const nodeSlots = slotsOf<typeof node>("node");
const screensSlots = slotsOf<typeof screens>("screens");

function settingsOf(ctx: CommandContext<ResolvedDbOptions>) {
	return dbSettings(ctx.options, {
		has: ctx.project.has,
		resolve: ctx.resolve,
	});
}

async function toolingOf(
	ctx: CommandContext<ResolvedDbOptions>,
): Promise<DatabaseTooling> {
	return databaseTooling(ctx.cwd, await settingsOf(ctx), ctx.env);
}

function onD1(settings: DbSettings, what: string): D1Settings {
	if (settings.dialect === "d1") return settings;
	throw new SlotformError(
		`${what} applies only to a database on Cloudflare D1.`,
		"DB_D1_ONLY",
	);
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

interface SeedRun {
	target: string;
	plan: SeedPlan | null;
	execute(plan: SeedPlan): Promise<void>;
}

async function localSeed(
	ctx: CommandContext<ResolvedDbOptions>,
): Promise<SeedRun> {
	const database = await toolingOf(ctx);
	return {
		target: database.target(),
		plan: await database.planSeed({ prune: true }),
		execute: (plan) => database.executeSeed(plan),
	};
}

async function remoteSeed(
	ctx: CommandContext<ResolvedDbOptions>,
	environment: string | null,
): Promise<SeedRun> {
	const settings = onD1(await settingsOf(ctx), "`--remote`");
	const store = { kind: "remote", environment } as const;
	return {
		target: `the remote D1 ${settings.binding}${environment ? ` of environment "${environment}"` : ""}`,
		plan: await planSeed(ctx.cwd, settings, ctx.env, store, { prune: true }),
		execute: (plan) => executeSeed(ctx.cwd, settings, ctx.env, store, plan),
	};
}

const INIT_DIALECTS = [
	{ label: "SQLite (a file)", value: "sqlite" },
	{ label: "PostgreSQL (a server)", value: "postgres" },
] as const;

const TEMPLATES: Record<DbSettings["dialect"], string> = {
	d1: "schema.ts",
	sqlite: "schema.ts",
	postgres: "schema-postgres.ts",
};

const DRIVERS: Record<
	DbSettings["dialect"],
	{ initDeps?: Record<string, string>; initDevDeps?: Record<string, string> }
> = {
	d1: { initDevDeps: { "better-sqlite3": "^13.2.0" } },
	sqlite: { initDeps: { "better-sqlite3": "^13.2.0" } },
	postgres: {
		initDeps: { pg: "^8.23.1" },
		initDevDeps: { "@types/pg": "^8.23.1" },
	},
};

const string = (value: string): TsExpression => ({ kind: "string", value });

const number = (value: number): TsExpression => ({ kind: "number", value });

const SQLITE_RUNTIME = "@slotform/db/runtime/sqlite";
const POSTGRES_RUNTIME = "@slotform/db/runtime/postgres";

function runtimeOf(settings: DbSettings): {
	source: string;
	options: Record<string, TsExpression>;
} {
	switch (settings.dialect) {
		case "d1":
			return {
				source: "@slotform/db/runtime",
				options: { binding: string(settings.binding) },
			};
		case "sqlite":
			return {
				source: SQLITE_RUNTIME,
				options: { fileVar: string(settings.fileVar) },
			};
		case "postgres": {
			const bounds = Object.entries(settings.pool).filter(
				(bound): bound is [string, number] => bound[1] !== undefined,
			);
			return {
				source: POSTGRES_RUNTIME,
				options: {
					urlVar: string(settings.urlVar),
					...(bounds.length === 0
						? {}
						: {
								pool: {
									kind: "object",
									properties: bounds.map(([key, value]) => ({
										key,
										value: number(value),
									})),
								},
							}),
				},
			};
		}
	}
}

function onNode(settings: DbSettings) {
	if (settings.dialect === "d1")
		throw new SlotformError(
			"A D1 database runs on cloudflare(), not node().",
			"DB_TARGET",
		);
	return settings.dialect === "postgres"
		? {
				source: POSTGRES_RUNTIME,
				service: "postgresClients",
				boot: "requirePostgresSchema",
				bootName: "db-schema",
				envVar: [{ key: "urlVar", value: string(settings.urlVar) }],
			}
		: {
				source: SQLITE_RUNTIME,
				service: "sqliteClients",
				boot: "migrateSqlite",
				bootName: "db-migrate",
				envVar: [{ key: "fileVar", value: string(settings.fileVar) }],
			};
}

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
			page: "postgres",
			trigger:
				"Running on PostgreSQL: its roles, row-level security, connections, provisioning, or a boot that refuses the database",
		},
		{
			page: "config",
			trigger: "Setting `db()` options, or creating the D1 database",
		},
	],

	slots: {
		schemaModules,
		dialect,
	},

	commands: {
		push: {
			description:
				"Push src/schema to the local database without a migration; a drop is reviewed first",
			options: { approve: APPROVE_FLAG },
			handler: async (ctx, flags) => {
				const database = await toolingOf(ctx);
				ctx.log.info(`Pushing schema to ${database.target()}...`);
				const done = await database.push((plan) =>
					approvePlan(ctx, plan, flags.approve, APPLY_DESTRUCTIVE),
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
				const database = await toolingOf(ctx);
				const migrations = await database.generate(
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
						onD1(await settingsOf(ctx), "`--remote`"),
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
				const database = await toolingOf(ctx);
				ctx.log.info(`Applying migrations to ${database.target()}...`);
				const run = await database.apply();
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
				const environment = remoteEnvironment(flags);
				const status = flags.remote
					? await migrationStatus(
							ctx.cwd,
							onD1(await settingsOf(ctx), "`--remote`"),
							ctx.env,
							{ remote: true, environment },
						)
					: await (await toolingOf(ctx)).status();
				ctx.log.info(status.target);
				for (const line of status.lines) ctx.log.info(line);
				if (status.problem)
					throw new SlotformError(status.problem, "DB_HISTORY");
			},
		},
		reset: {
			description:
				"Empty the local database, deleting everything in it; the next `slotform dev` rebuilds it",
			options: { approve: APPROVE_FLAG },
			handler: async (ctx, flags) => {
				const database = await toolingOf(ctx);
				const done = await database.reset((plan) =>
					approvePlan(ctx, plan, flags.approve, APPLY_DESTRUCTIVE),
				);
				if (done)
					ctx.log.success(
						"The local database is empty. Run `slotform dev` to recreate it.",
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
				onD1(await settingsOf(ctx), "`slotform db create`");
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
				"Check that the migrations are a complete set, match src/schema, keep full-text triggers and apply from nothing (on PostgreSQL, to a scratch database beside the configured one)",
			handler: async (ctx) => {
				const problems: string[] = [];
				for (const check of (await toolingOf(ctx)).checks) {
					const problem = await check.run();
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
				const { target, plan, execute } = flags.remote
					? await remoteSeed(ctx, environment)
					: await localSeed(ctx);
				if (plan === null) {
					ctx.log.info("No src/schema/seed.ts found: nothing to seed.");
					return;
				}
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
				await execute(plan);
				ctx.log.success(`Seeded ${target}`);
			},
		},
	},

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
		const remoteSeeds = new Map<string | null, Promise<SeedPlan | null>>();
		const remoteSeedPlan = (ctx: ContributionCtx, target: DeployTarget) => {
			let plan = remoteSeeds.get(target.environment);
			if (!plan) {
				plan = d1(ctx).then((resolved) =>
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

			cliSlots.initDeps.contribute(
				async (ctx) => DRIVERS[(await settings(ctx)).dialect].initDeps,
			),

			cliSlots.initDevDeps.contribute(
				async (ctx) => DRIVERS[(await settings(ctx)).dialect].initDevDeps,
			),

			cloudflareSlots.bindings.contribute(async (ctx) => {
				const { binding, databaseId, migrations } = await d1(ctx);
				return {
					kind: "d1",
					binding,
					databaseName: databaseId,
					databaseId,
					migrationsDir: migrations,
				};
			}),

			api.slots.env.contribute(async (ctx) => {
				const current = await settings(ctx);
				if (current.dialect === "d1") return undefined;
				return current.dialect === "sqlite"
					? { name: current.fileVar, devDefault: current.path }
					: { name: current.urlVar, devDefault: "" };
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

			...[
				cliSlots.deployChecks.contribute((ctx) =>
					ctx.has("cloudflare")
						? {
								plugin: "db",
								review: async (target) => {
									if (target.environment === null)
										assertDeployableDatabaseId((await d1(ctx)).databaseId);
									return undefined;
								},
							}
						: undefined,
				),

				cliSlots.deployChecks.contribute((ctx) =>
					ctx.has("cloudflare")
						? {
								plugin: "db",
								review: async () => {
									const checks = migrationChecks(
										ctx.cwd,
										await d1(ctx),
										ctx.env,
									);
									for (const check of checks) {
										const problem = await check.run();
										if (problem) throw new SlotformError(problem, check.code);
									}
									return undefined;
								},
							}
						: undefined,
				),

				cliSlots.deployChecks.contribute((ctx) =>
					ctx.has("cloudflare")
						? {
								plugin: "db",
								review: async (target) => {
									const current = await d1(ctx);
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
										await d1(ctx),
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
									await d1(ctx),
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
