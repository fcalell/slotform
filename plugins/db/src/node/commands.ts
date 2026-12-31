import { basename } from "node:path";
import {
	APPROVE_FLAG,
	approvePlan,
	type CommandContext,
	type CommandDefinition,
} from "@slotform/cli";
import { SlotformError } from "@slotform/cli/errors";
import type { ResolvedDbOptions } from "../types.ts";
import { createD1Database } from "./d1/create.ts";
import { applyMigrationsRemote } from "./d1/history.ts";
import { executeSeed, planSeed } from "./d1/seed.ts";
import { d1Status } from "./d1/wrangler.ts";
import { describeSeedPlan, type SeedPlan, seedDeletes } from "./seed.ts";
import { dbSettings, onD1 } from "./settings.ts";
import { type DatabaseTooling, databaseTooling } from "./tooling.ts";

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
		plan: await planSeed(ctx.cwd, settings, ctx.env, store, {
			prune: true,
			fresh: false,
		}),
		execute: (plan) => executeSeed(ctx.cwd, settings, ctx.env, store, plan),
	};
}

export const commands: Record<
	string,
	CommandDefinition<ResolvedDbOptions, Record<string, unknown>>
> = {
	push: {
		description:
			"Push src/schema to the local database without a migration; a drop is reviewed first",
		options: { approve: APPROVE_FLAG },
		handler: async (ctx, flags) => {
			const database = await toolingOf(ctx);
			ctx.log.info(`Pushing schema to ${database.target()}...`);
			await database.push((plan) =>
				approvePlan(ctx, plan, flags.approve, APPLY_DESTRUCTIVE),
			);
			ctx.log.success("Schema pushed");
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
				? await d1Status(
						ctx.cwd,
						onD1(await settingsOf(ctx), "`--remote`").binding,
						{ kind: "remote", environment },
						ctx.env,
					)
				: await (await toolingOf(ctx)).status();
			ctx.log.info(status.target);
			for (const line of status.lines) ctx.log.info(line);
			if (status.problem) throw new SlotformError(status.problem, "DB_HISTORY");
		},
	},
	reset: {
		description:
			"Empty the local database, deleting everything in it; the next `slotform dev` rebuilds it",
		options: { approve: APPROVE_FLAG },
		handler: async (ctx, flags) => {
			const database = await toolingOf(ctx);
			await database.reset((plan) =>
				approvePlan(ctx, plan, flags.approve, APPLY_DESTRUCTIVE),
			);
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
				await approvePlan(
					ctx,
					[`Seed ${target}:`, ...items],
					flags.approve,
					APPLY_DESTRUCTIVE,
				);
			} else {
				ctx.log.info([`Seed ${target}:`, ...items].join("\n"));
			}
			await execute(plan);
			ctx.log.success(`Seeded ${target}`);
		},
	},
};
