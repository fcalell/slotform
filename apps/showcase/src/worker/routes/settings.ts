import { procedure } from "virtual:slotform-procedure";
import { ApiError } from "@slotform/api/error";
import { z } from "@slotform/api/schema";
import { region } from "../schemas.ts";

export const settings = {
	// The workspace's general settings as the server holds them.
	general: procedure({ reads: ["settings"] })
		.output(
			z.object({
				name: z.string(),
				slug: z.string(),
				about: z.string(),
				region,
			}),
		)
		.query(() => {
			throw new ApiError("NOT_FOUND");
		}),

	// One setting at a time: the settings page commits by field, so each key is
	// optional and a call carries the one that changed.
	save: procedure({ writes: ["settings"] })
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

// The endpoints the workspace posts deploy events to, each named by its owner.
export const webhooks = {
	list: procedure({ reads: ["webhooks"] })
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
	list: procedure({ reads: ["devices"] })
		.output(z.array(z.string()))
		.query(() => []),

	unpair: procedure({ writes: ["devices"] })
		.input(z.object({ name: z.string() }))
		.mutation(() => undefined),
};
