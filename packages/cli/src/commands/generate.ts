import { relative } from "node:path";
import { log } from "@clack/prompts";
import { assertSettled } from "../lib/change.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import {
	type Output,
	type PublishReport,
	publishOutputs,
} from "../lib/outputs.ts";
import { loadProject, type Project } from "../lib/project.ts";

export async function artifactOutputs(project: Project): Promise<Output[]> {
	return (await project.graph.entries(cliSlots.artifactFiles)).map(
		({ plugin, value }) => ({ ...value, plugin }),
	);
}

export async function reservedOutputs(project: Project): Promise<string[]> {
	const scaffolds = await project.graph.resolve(cliSlots.initScaffolds);
	return [
		relative(project.root, project.config),
		...scaffolds.map((s) => s.target),
	];
}

export async function generateProject(
	project: Project,
	{ adopt = false }: { adopt?: boolean } = {},
): Promise<PublishReport> {
	assertSettled(project.root);
	const { graph } = project;
	const [artifacts, reserved, late] = await Promise.all([
		artifactOutputs(project),
		reservedOutputs(project),
		graph.entries(cliSlots.postWrite),
	]);
	const report = await publishOutputs(
		project.root,
		artifacts,
		async () =>
			(
				await Promise.all(
					late.map(async ({ plugin, value }) =>
						(await value()).map((file) => ({ ...file, plugin })),
					),
				)
			).flat(),
		{ adopt, reserved },
	);
	if (report.replaced.length > 0) {
		log.warn(`Replaced with generated content: ${report.replaced.join(", ")}`);
	}
	if (report.removed.length > 0) {
		log.info(`Removed obsolete generated files: ${report.removed.join(", ")}`);
	}
	if (report.kept.length > 0) {
		log.warn(
			`No longer generated but edited, so kept as yours: ${report.kept.join(", ")}`,
		);
	}
	return report;
}

export async function generate(
	configPath: string,
	env: NodeJS.ProcessEnv,
	options: { adopt?: boolean } = {},
): Promise<Project> {
	const cwd = process.cwd();
	assertSettled(cwd);
	const project = await loadProject({ configPath, cwd, env });
	await generateProject(project, options);
	return project;
}
