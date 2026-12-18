import { procedure } from "virtual:slotform-procedure";
import { z } from "@slotform/api/schema";

export const sprints = {
	tasks: procedure({ expose: { client: true }, reads: ["sprints"] })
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
		.query(() => []),

	bands: procedure({ expose: { client: true }, reads: ["sprints"] })
		.output(z.array(z.object({ key: z.string(), label: z.string() })))
		.query(() => []),

	owners: procedure({ expose: { client: true }, reads: ["sprints"] })
		.output(z.array(z.object({ value: z.string(), label: z.string() })))
		.query(() => []),

	assign: procedure({ expose: { client: true }, writes: ["sprints"] })
		.input(z.object({ id: z.string(), owner: z.string() }))
		.mutation(() => undefined),
};
