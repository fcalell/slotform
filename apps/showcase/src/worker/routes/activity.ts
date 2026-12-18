import { query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

export const activity = {
	weeks: query({ expose: { client: true }, reads: ["activity"] })
		.output(z.array(z.object({ week: z.string(), count: z.number() })))
		.run(() => []),

	hours: query({ expose: { client: true }, reads: ["activity"] })
		.output(z.array(z.object({ hour: z.string(), count: z.number() })))
		.run(() => []),
};
