import { mutation, query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";
import { status } from "../schemas.ts";

const domain = z.object({
	name: z.string(),
	state: status,
	meta: z.string(),
});

export const domains = {
	list: query({ expose: { client: true }, reads: ["domains"] })
		.output(z.array(domain))
		.run(() => []),

	verify: mutation({ expose: { client: true }, writes: ["domains"] })
		.input(z.object({ name: z.string(), code: z.string().length(6) }))
		.run(() => undefined),
};
