import type { BuildStep } from "../specs.ts";
import { runChild } from "./child.ts";
import { StepFailedError } from "./errors.ts";

export async function runStep(
	step: BuildStep,
	env: NodeJS.ProcessEnv,
): Promise<void> {
	if ("run" in step) {
		await step.run();
		return;
	}
	const { command, args, cwd } = step.exec;
	const run = runChild(command, args, { stdio: "inherit", cwd, env });
	if (!run.ok) throw new StepFailedError(step.name, command, run.ending);
}
