import { procedure } from "virtual:slotform-procedure";
import { z } from "@slotform/api/schema";
import { status } from "../schemas.ts";

const domain = z.object({
	name: z.string(),
	state: status,
	meta: z.string(),
});

export const domains = {
	list: procedure({ expose: { client: true }, reads: ["domains"] })
		.output(z.array(domain))
		.query(() => []),

	verify: procedure({ expose: { client: true }, writes: ["domains"] })
		.input(z.object({ name: z.string(), code: z.string().length(6) }))
		.mutation(() => undefined),
};
