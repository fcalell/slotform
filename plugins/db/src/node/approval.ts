import { createHash } from "node:crypto";
import type { CommandContext } from "@slotform/cli";
import { SlotformError } from "@slotform/cli/errors";

export const APPROVE_FLAG = {
	type: "string" as const,
	description:
		"Run a destructive plan without a terminal: the digest `slotform` printed for that exact plan",
};

export async function approveDestructive(
	ctx: Pick<CommandContext<unknown>, "log" | "prompt">,
	plan: string[],
	approved: unknown,
): Promise<boolean> {
	const digest = createHash("sha256")
		.update(plan.join("\n"))
		.digest("hex")
		.slice(0, 12);
	ctx.log.warn([...plan, `Plan digest: ${digest}`].join("\n"));
	if (typeof approved === "string") {
		if (approved === digest) return true;
		throw new SlotformError(
			`--approve ${approved} does not match this plan (${digest}): the store changed since it was reviewed. Review the plan above again.`,
			"DB_PLAN_CHANGED",
		);
	}
	if (!process.stdin.isTTY)
		throw new SlotformError(
			`Refusing a destructive change without a terminal. Review the plan above, then rerun with --approve ${digest}.`,
			"DB_UNATTENDED",
		);
	return ctx.prompt.confirm("Apply this destructive change?");
}
