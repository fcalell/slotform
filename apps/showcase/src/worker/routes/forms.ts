import { mutation } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

export const forms = {
	submit: mutation({ expose: { client: true }, writes: ["forms"] })
		.input(
			z.object({
				workspaceId: z.string(),
				title: z.string().min(1),
				why: z.string().optional(),
				kind: z.enum(["change", "measurement", "question"]),
				priority: z.enum(["low", "normal", "high"]).optional(),
				density: z.enum(["compact", "full"]).default("compact"),
				seats: z.number().int(),
				budget: z.number().optional(),
				due: z.date().optional(),
				urgent: z.boolean(),
				notify: z.boolean().optional(),
				channels: z.array(z.enum(["email", "slack", "sms"])).optional(),
				owner: z.string().optional(),
				directory: z.string().optional(),
			}),
		)
		.run(() => ({ id: "request-1" })),

	alert: mutation({ expose: { client: true }, writes: ["forms"] })
		.input(
			z.object({
				workspaceId: z.string(),
				via: z.enum(["email", "webhook"]),
				url: z.string().optional(),
				owner: z.string(),
				hours: z.object({ from: z.number().int(), to: z.number().int() }),
			}),
		)
		.run(() => ({ id: "alert-1" })),

	connect: mutation({ expose: { client: true }, writes: ["forms"] })
		.input(
			z.object({
				workspaceId: z.string(),
				provider: z.enum(["github", "gitlab"]),
				repo: z.string().min(1),
				token: z.string().min(1),
			}),
		)
		.run(() => ({ id: "connection-1" })),

	rename: mutation({ expose: { client: true }, writes: ["forms"] })
		.input(z.object({ workspaceId: z.string(), name: z.string().min(1) }))
		.run(() => ({ id: "workspace-1" })),
};
