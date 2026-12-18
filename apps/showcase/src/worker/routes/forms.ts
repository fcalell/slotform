import { procedure } from "virtual:slotform-procedure";
import { z } from "@slotform/api/schema";

export const forms = {
	submit: procedure({ expose: { client: true }, writes: ["forms"] })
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
		.mutation(() => ({ id: "request-1" })),

	alert: procedure({ expose: { client: true }, writes: ["forms"] })
		.input(
			z.object({
				workspaceId: z.string(),
				via: z.enum(["email", "webhook"]),
				url: z.string().optional(),
				owner: z.string(),
				hours: z.object({ from: z.number().int(), to: z.number().int() }),
			}),
		)
		.mutation(() => ({ id: "alert-1" })),

	rename: procedure({ expose: { client: true }, writes: ["forms"] })
		.input(z.object({ workspaceId: z.string(), name: z.string().min(1) }))
		.mutation(() => ({ id: "workspace-1" })),
};
