import { procedure } from "virtual:slotform-procedure";
import { z } from "@slotform/api/schema";
import { status } from "../schemas.ts";

const stage = z.enum(["review", "staging", "production"]);

const release = z.object({
	id: z.string(),
	name: z.string(),
	stage,
	state: status,
	age: z.string(),
});

export const releases = {
	list: procedure({ expose: { client: true }, reads: ["releases"] })
		.input(
			z.object({
				stage: stage.optional(),
			}),
		)
		.output(z.array(release))
		.query(() => []),

	quota: procedure({ expose: { client: true }, reads: ["releases"] })
		.output(z.object({ left: z.number(), resets: z.string() }))
		.query(() => ({ left: 0, resets: "" })),

	stages: procedure({ expose: { client: true }, reads: ["releases"] })
		.output(
			z.array(
				z.object({
					value: stage,
					label: z.string(),
					count: z.number(),
				}),
			),
		)
		.query(() => []),

	shipped: procedure({ expose: { client: true }, reads: ["releases"] })
		.output(z.object({ count: z.number() }))
		.query(() => ({ count: 0 })),

	rolledBack: procedure({ expose: { client: true }, reads: ["releases"] })
		.output(z.object({ count: z.number() }))
		.query(() => ({ count: 0 })),
};
