import { procedure } from "virtual:slotform-procedure";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";
import { region } from "../schemas.ts";

export const settings = {
	general: procedure({ expose: { client: true }, reads: ["settings"] })
		.output(
			z.object({
				name: z.string(),
				slug: z.string(),
				about: z.string(),
				region,
			}),
		)
		.query(() => {
			throw refuse("Not found", { reason: "missing" });
		}),

	save: procedure({ expose: { client: true }, writes: ["settings"] })
		.input(
			z.object({
				name: z.string().optional(),
				slug: z.string().optional(),
				about: z.string().optional(),
				region: region.optional(),
				failed: z.boolean().optional(),
				weekly: z.boolean().optional(),
				digest: z.enum(["day", "week", "month"]).optional(),
				threshold: z.number().min(1).max(20).optional(),
				image: z
					.enum([
						"node-24",
						"node-22",
						"node-20",
						"bun-1",
						"deno-2",
						"python-3",
						"go-1",
					])
					.optional(),
			}),
		)
		.mutation(() => undefined),
};

export const webhooks = {
	list: procedure({ expose: { client: true }, reads: ["webhooks"] })
		.output(
			z.array(
				z.object({
					id: z.string(),
					name: z.string(),
					url: z.string(),
					added: z.string(),
				}),
			),
		)
		.query(() => []),
};

export const devices = {
	list: procedure({ expose: { client: true }, reads: ["devices"] })
		.output(z.array(z.string()))
		.query(() => []),

	unpair: procedure({ expose: { client: true }, writes: ["devices"] })
		.input(z.object({ name: z.string() }))
		.mutation(() => undefined),
};
