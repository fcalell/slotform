import { query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

const project = z.object({
	name: z.string(),
	meta: z.string(),
	age: z.string(),
});

export const projects = {
	list: query({ expose: { client: true }, reads: ["projects"] })
		.input(z.object({ stage: z.enum(["building", "preview", "production"]) }))
		.output(z.array(project))
		.run(() => []),
};
