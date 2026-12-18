import { procedure } from "virtual:slotform-procedure";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";

const role = z.enum(["owner", "admin", "member", "viewer"]);

const member = z.object({
	id: z.string(),
	name: z.string(),
	email: z.string(),
	role,
	team: z.string(),
	deploys: z.boolean(),
	active: z.string(),
});

export const members = {
	list: procedure({ expose: { client: true }, reads: ["members"] })
		.output(z.array(member))
		.query(() => []),

	update: procedure({ expose: { client: true }, writes: ["members"] })
		.input(
			z.object({
				id: z.string(),
				role: role.optional(),
				team: z.string().optional(),
				deploys: z.boolean().optional(),
			}),
		)
		.output(member)
		.mutation(() => {
			throw refuse("Not found", { reason: "missing" });
		}),

	invite: procedure({ expose: { client: true }, writes: ["members"] })
		.input(
			z.object({
				email: z.string(),
				role: role.exclude(["owner"]),
				permissions: z.array(z.enum(["deploy", "domains", "billing", "logs"])),
			}),
		)
		.mutation(() => undefined),

	revokeInvitation: procedure({
		expose: { client: true },
		writes: ["members"],
	}).mutation(() => undefined),
};
