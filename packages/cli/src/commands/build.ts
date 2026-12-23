import { intro, log, outro } from "@clack/prompts";
import { assertSettled } from "../lib/change.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import type { Graph } from "../lib/graph.ts";
import { assertUnlinked } from "../lib/install.ts";
import { completedGeneration } from "../lib/outputs.ts";
import { loadProject } from "../lib/project.ts";
import { runStep } from "../lib/run-step.ts";
import type { Phase } from "../specs.ts";
import { generateProject } from "./generate.ts";

const PHASE_LABEL = {
	pre: "Pre-build",
	main: "Building",
	post: "Post-build",
} satisfies Record<Phase, string>;

export async function buildApp(
	configPath: string,
	env: NodeJS.ProcessEnv,
): Promise<{ graph: Graph; generation: string }> {
	const cwd = process.cwd();
	assertSettled(cwd);
	assertUnlinked(cwd, env);
	const project = await loadProject({ configPath, cwd, env });
	await generateProject(project);
	const { graph } = project;
	const steps = await graph.resolve(cliSlots.buildSteps);
	const generation = completedGeneration(cwd);
	for (const step of steps) {
		log.step(`${PHASE_LABEL[step.phase]}: ${step.name}`);
		await runStep(step, env);
		completedGeneration(cwd, generation);
	}
	return { graph, generation };
}

export async function build(
	configPath: string,
	env: NodeJS.ProcessEnv,
): Promise<void> {
	intro("slotform build");
	await buildApp(configPath, env);
	outro("Build complete");
}
