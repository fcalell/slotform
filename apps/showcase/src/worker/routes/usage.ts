import { mutation, query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

const day = z.object({
	day: z.string(),
	value: z.number(),
	parts: z.record(z.string(), z.number()).optional(),
	at: z.string().optional(),
});

const meter = z.object({
	label: z.string(),
	value: z.number(),
	max: z.number(),
	meta: z.string(),
});

const planFact = z.object({
	label: z.string(),
	values: z.tuple([z.string(), z.string()]),
});

export const usage = {
	month: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.object({ resets: z.string(), meters: z.array(meter) }))
		.run(() => ({ resets: "", meters: [] })),

	requests: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.array(day))
		.run(() => []),

	minutes: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.array(day))
		.run(() => []),

	cron: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.array(day))
		.run(() => []),

	plan: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.object({ billed: planFact, facts: z.array(planFact) }))
		.run(() => ({
			billed: { label: "Billed", values: ["", ""] },
			facts: [],
		})),

	upgrade: mutation({ expose: { client: true }, writes: ["usage"] }).run(
		() => undefined,
	),
};
