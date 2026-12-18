import { mutation, query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

const turn = z.object({
	id: z.string(),
	author: z.enum(["you", "other", "system"]),
	body: z.string(),
	at: z.string(),
	deploy: z.string().optional(),
});

export const assistant = {
	history: query({ expose: { client: true }, reads: ["turns"] })
		.output(z.array(turn))
		.run(() => []),

	say: mutation({ expose: { client: true }, writes: ["turns"] })
		.input(turn.pick({ author: true, body: true, deploy: true }))
		.run(() => undefined),
};

export const tasks = {
	list: query({ expose: { client: true }, reads: ["tasks"] })
		.output(
			z.array(
				z.object({ id: z.string(), title: z.string(), meta: z.string() }),
			),
		)
		.run(() => []),
};
