import { query } from "virtual:slotform-operations";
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
	list: query({ expose: { client: true }, reads: ["releases"] })
		.input(
			z.object({
				stage: stage.optional(),
			}),
		)
		.output(z.array(release))
		.run(() => []),

	quota: query({ expose: { client: true }, reads: ["releases"] })
		.output(z.object({ left: z.number(), resets: z.string() }))
		.run(() => ({ left: 0, resets: "" })),

	stages: query({ expose: { client: true }, reads: ["releases"] })
		.output(
			z.array(
				z.object({
					value: stage,
					label: z.string(),
					count: z.number(),
				}),
			),
		)
		.run(() => []),

	shipped: query({ expose: { client: true }, reads: ["releases"] })
		.output(z.object({ count: z.number() }))
		.run(() => ({ count: 0 })),

	rolledBack: query({ expose: { client: true }, reads: ["releases"] })
		.output(z.object({ count: z.number() }))
		.run(() => ({ count: 0 })),
};
