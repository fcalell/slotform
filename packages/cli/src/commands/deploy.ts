import { intro, log, outro } from "@clack/prompts";
import { cliSlots } from "../lib/cli-slots.ts";
import { completedGeneration } from "../lib/outputs.ts";
import { confirm } from "../lib/prompt.ts";
import type { DeployPlan, DeployTarget } from "../specs.ts";
import { buildApp } from "./build.ts";

interface DeployOptions {
	config: string;
	env: NodeJS.ProcessEnv;
	environment: string | null;
	yes: boolean;
}

const PHASES = ["pre", "main", "post"] as const;

export async function deploy(options: DeployOptions): Promise<void> {
	const target: DeployTarget = { environment: options.environment };
	const named = target.environment ?? "production";
	intro(`slotform deploy (${named})`);

	const { graph, generation } = await buildApp(options.config, options.env);
	const [checks, steps] = await Promise.all([
		graph.resolve(cliSlots.deployChecks),
		graph.resolve(cliSlots.deploySteps),
	]);
	if (steps.length === 0) {
		throw new Error(
			"Nothing deploys this app: no plugin of slotform.config.ts contributes a deploy step (a Node server is shipped from `slotform build`'s bundle).",
		);
	}

	const plans: { plugin: string; plan: DeployPlan }[] = [];
	for (const check of checks) {
		const plan = await check.review(target);
		if (plan) plans.push({ plugin: check.plugin, plan });
	}
	log.info(`Deploy plan for ${named}:`);
	for (const { plugin, plan } of plans) {
		log.info(`  ${plugin}: ${plan.description}`);
		for (const item of plan.items) {
			log.info(`    - ${item.label}${item.detail ? ` (${item.detail})` : ""}`);
		}
	}
	const ordered = PHASES.flatMap((phase) =>
		steps.filter((step) => step.phase === phase),
	);
	for (const step of ordered) log.info(`  then: ${step.name}`);

	if (!options.yes) {
		if (!process.stdin.isTTY) {
			throw new Error(
				"slotform deploy changes remote state: approve the plan above with --yes when no terminal can confirm it.",
			);
		}
		if (!(await confirm(`Deploy to ${named}?`))) {
			outro("Aborted.");
			return;
		}
	}

	for (const step of ordered) {
		log.step(`Deploying: ${step.name}`);
		completedGeneration(process.cwd(), generation);
		await step.run(target);
		log.success(`${step.name} deployed`);
	}

	outro(`Deployed to ${named}`);
}
