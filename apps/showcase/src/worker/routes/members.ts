import { mutation, query } from "virtual:slotform-operations";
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
	list: query({ expose: { client: true }, reads: ["members"] })
		.output(z.array(member))
		.run(() => []),

	update: mutation({ expose: { client: true }, writes: ["members"] })
		.input(
			z.object({
				id: z.string(),
				role: role.optional(),
				team: z.string().optional(),
				deploys: z.boolean().optional(),
			}),
		)
		.output(member)
		.run(() => {
			throw refuse("Not found", { reason: "missing" });
		}),

	invite: mutation({ expose: { client: true }, writes: ["members"] })
		.input(
			z.object({
				email: z.string(),
				role: role.exclude(["owner"]),
				permissions: z.array(z.enum(["deploy", "domains", "billing", "logs"])),
			}),
		)
		.run(() => undefined),

	revokeInvitation: mutation({
		expose: { client: true },
		writes: ["members"],
	}).run(() => undefined),
};
