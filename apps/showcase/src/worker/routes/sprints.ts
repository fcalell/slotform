import { mutation, query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

export const sprints = {
	tasks: query({ expose: { client: true }, reads: ["sprints"] })
		.output(
			z.array(
				z.object({
					id: z.string(),
					title: z.string(),
					area: z.string(),
					sprint: z.string(),
					owner: z.string().nullable(),
				}),
			),
		)
		.run(() => []),

	bands: query({ expose: { client: true }, reads: ["sprints"] })
		.output(z.array(z.object({ key: z.string(), label: z.string() })))
		.run(() => []),

	owners: query({ expose: { client: true }, reads: ["sprints"] })
		.output(z.array(z.object({ value: z.string(), label: z.string() })))
		.run(() => []),

	assign: mutation({ expose: { client: true }, writes: ["sprints"] })
		.input(z.object({ id: z.string(), owner: z.string() }))
		.run(() => undefined),
};
