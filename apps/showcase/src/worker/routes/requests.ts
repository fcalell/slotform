import { procedure } from "virtual:slotform-procedure";
import { selector, z } from "@slotform/api/schema";
import { status } from "../schemas.ts";

const request = z.object({
	id: z.string(),
	method: z.enum(["GET", "POST", "PUT", "DELETE"]),
	path: z.string(),
	state: status,
	took: z.number(),
	at: z.string(),
});

const query = z.object({ q: z.string().optional() });

export const requests = {
	list: procedure({
		reads: ["requests"],
		paginated: "window",
		sort: ["at", "path", "took"],
	})
		.input(query)
		.output(
			z.object({
				data: z.array(request),
				total: z.number(),
				offset: z.number(),
			}),
		)
		.query(() => ({ data: [], total: 0, offset: 0 })),

	remove: procedure({ writes: ["requests"] })
		.input(z.object({ requests: selector(query) }))
		.mutation(() => undefined),
};
