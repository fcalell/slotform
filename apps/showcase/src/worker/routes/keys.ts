import { mutation, query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

const scope = z.enum(["read", "write", "admin"]);

const fact = z.object({ label: z.string(), value: z.string() });

export const keys = {
	preview: query({ expose: { client: true }, reads: ["keys"] })
		.input(
			z.object({
				name: z.string().optional(),
				scope: scope.optional(),
				tokenLength: z.number().optional(),
			}),
		)
		.output(z.array(fact))
		.run(() => []),

	create: mutation({ expose: { client: true }, writes: ["keys"] })
		.input(
			z.object({
				name: z.string().min(1),
				scope,
				token: z.string().min(1),
				expires: z.enum(["day", "month", "year"]).optional(),
				note: z.string().optional(),
			}),
		)
		.run(() => undefined),
};
