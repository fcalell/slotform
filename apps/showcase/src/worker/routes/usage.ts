import { procedure } from "virtual:slotform-procedure";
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
	month: procedure({ reads: ["usage"] })
		.output(z.object({ resets: z.string(), meters: z.array(meter) }))
		.query(() => ({ resets: "", meters: [] })),

	requests: procedure({ reads: ["usage"] })
		.output(z.array(day))
		.query(() => []),

	minutes: procedure({ reads: ["usage"] })
		.output(z.array(day))
		.query(() => []),

	cron: procedure({ reads: ["usage"] })
		.output(z.array(day))
		.query(() => []),

	plan: procedure({ reads: ["usage"] })
		.output(z.object({ billed: planFact, facts: z.array(planFact) }))
		.query(() => ({
			billed: { label: "Billed", values: ["", ""] },
			facts: [],
		})),

	upgrade: procedure({ writes: ["usage"] }).mutation(() => undefined),
};
