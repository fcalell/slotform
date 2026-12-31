import { type ContributionCtx, slotsOf } from "@slotform/cli";
import { cliSlots } from "@slotform/cli/cli-slots";
import { SlotformError } from "@slotform/cli/errors";
import type { DeployTarget } from "@slotform/cli/specs";
import type { cloudflare } from "@slotform/cloudflare";
import type { D1Settings } from "../../types.ts";
import { migrationsDir } from "../layout.ts";
import { describeSeedPlan, type SeedPlan } from "../seed.ts";
import { sqliteChecks } from "../sqlite/migrations.ts";
import { assertDeployableDatabaseId } from "./create.ts";
import { applyMigrationsRemote, remotePending } from "./history.ts";
import { committedDrops, formatUnsafeRollout } from "./rollout.ts";
import { executeSeed, planSeed } from "./seed.ts";

const cloudflareSlots = slotsOf<typeof cloudflare>("cloudflare");

export function d1Contributions(
	d1: (ctx: ContributionCtx) => Promise<D1Settings>,
	databaseId: string | undefined,
) {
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
					{ prune: false, fresh: false },
				),
			);
			remoteSeeds.set(target.environment, plan);
		}
		return plan;
	};

	return [
		cliSlots.initPrompts.contribute(() => ({
			plugin: "db",
			joins: ["cloudflare"],
			ask: async ({ prompt, plugins }) =>
				plugins.includes("cloudflare")
					? {
							databaseId: await prompt.text("D1 database ID:", {
								default: databaseId,
							}),
						}
					: {},
		})),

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
							const checks = sqliteChecks(ctx.cwd, await d1(ctx), ctx.env);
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
								migrationsDir(ctx.cwd, current),
								target.environment,
								ctx.env,
							);
							if (pending.length === 0) return undefined;
							const unsafe = formatUnsafeRollout(
								ctx.cwd,
								current,
								applied.length,
							);
							if (unsafe) throw new SlotformError(unsafe, "DB_UNSAFE_ROLLOUT");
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
							if (plan === null || plan.tables.length === 0) return undefined;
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
	];
}
