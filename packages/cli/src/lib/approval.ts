import { createHash } from "node:crypto";
import type { CommandContext, PromptContext } from "./create-plugin.ts";
import { DeclinedError, SlotformError } from "./errors.ts";

export async function approve(
	prompt: Pick<PromptContext, "confirm">,
	question: string,
): Promise<void> {
	if (!(await prompt.confirm(question))) throw new DeclinedError();
}

/** The `--approve <digest>` flag of a command that runs a reviewed plan: add it to the command's `options` and pass its value to `approvePlan`. */
export const APPROVE_FLAG = {
	type: "string" as const,
	description:
		"Run the reviewed plan without a terminal: the digest `slotform` printed for that exact plan",
};

/** Prints `plan` with its digest and asks `question` in a terminal. Without one, only `--approve` with that plan's digest runs it, so a plan that changed since it was reviewed never runs. Returns only when the plan is approved: a no ends the command with a failure. */
export async function approvePlan(
	ctx: Pick<CommandContext<unknown>, "log" | "prompt">,
	plan: string[],
	approved: unknown,
	question: string,
): Promise<void> {
	const digest = createHash("sha256")
		.update(plan.join("\n"))
		.digest("hex")
		.slice(0, 12);
	ctx.log.warn([...plan, `Plan digest: ${digest}`].join("\n"));
	if (typeof approved === "string") {
		if (approved === digest) return;
		throw new SlotformError(
			`--approve ${approved} does not match this plan (${digest}): what it acts on changed since it was reviewed. Review the plan above again.`,
			"PLAN_CHANGED",
		);
	}
	if (!process.stdin.isTTY)
		throw new SlotformError(
			`Refusing to run this plan without a terminal. Review it above, then rerun with --approve ${digest}.`,
			"PLAN_UNATTENDED",
		);
	await approve(ctx.prompt, question);
}
