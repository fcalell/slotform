import { mutation, query } from "virtual:slotform-operations";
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

const filter = z.object({ q: z.string().optional() });

export const requests = {
	list: query({
		expose: { client: true },
		reads: ["requests"],
		paginated: "window",
		sort: ["at", "path", "took"],
	})
		.input(filter)
		.output(request)
		.run(() => ({ data: [], total: 0, offset: 0 })),

	removable: query({
		expose: { client: true },
		reads: ["requests"],
		selects: "requests.remove",
	})
		.input(filter)
		.run(() => []),

	remove: mutation({ expose: { client: true }, writes: ["requests"] })
		.input(z.object({ requests: selector(filter) }))
		.run(() => undefined),
};
