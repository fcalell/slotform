import { procedure } from "virtual:slotform-procedure";
import { z } from "@slotform/api/schema";

export const activity = {
	weeks: procedure({ reads: ["activity"] })
		.output(z.array(z.object({ week: z.string(), count: z.number() })))
		.query(() => []),

	hours: procedure({ reads: ["activity"] })
		.output(z.array(z.object({ hour: z.string(), count: z.number() })))
		.query(() => []),
};
