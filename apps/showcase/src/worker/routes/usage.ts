import { mutation, query } from "virtual:slotform-operations";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";
import { organization } from "@slotform/auth/scope";
import { changePlan, planOf, planVersion } from "../plan.ts";

const day = z.object({
	day: z.string(),
	value: z.number(),
	parts: z.record(z.string(), z.number()).optional(),
	at: z.string().optional(),
});

const meter = z.object({
	label: z.string(),
	value: z.number(),
	max: z.number(),
	meta: z.string(),
});

const planFact = z.object({
	label: z.string(),
	values: z.tuple([z.string(), z.string()]),
});

const FACTS = {
	billed: {
		label: "Billed",
		values: ["$120 a month", "$480 a month"] as [string, string],
	},
	facts: [
		{
			label: "Requests",
			values: ["1M a month", "10M a month"] as [string, string],
		},
		{
			label: "Build minutes",
			values: ["6,000 a month", "25,000 a month"] as [string, string],
		},
		{ label: "Storage", values: ["10 GB", "100 GB"] as [string, string] },
	],
};

export const usage = {
	month: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.object({ resets: z.string(), meters: z.array(meter) }))
		.run(() => ({ resets: "", meters: [] })),

	requests: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.array(day))
		.run(() => []),

	minutes: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.array(day))
		.run(() => []),

	cron: query({ expose: { client: true }, reads: ["usage"] })
		.output(z.array(day))
		.run(() => []),

	plan: query({
		expose: { client: true },
		auth: true,
		scope: organization,
		reads: ["plan"],
		records: { plan: "organizationId" },
	})
		.input(z.object({}))
		.output(
			z.object({
				name: z.enum(["team", "business"]),
				version: z.string(),
				billed: planFact,
				facts: z.array(planFact),
			}),
		)
		.run(async ({ input, context }) => {
			const { name, version } = await planOf(context.db, input.organizationId);
			return { name, version, ...FACTS };
		}),

	upgrade: mutation({
		expose: { client: true },
		auth: true,
		scope: organization,
		can: ["update", "organization"],
		writes: ["plan"],
		records: { plan: "organizationId" },
		revisionField: "version",
	})
		.input(z.object({ version: planVersion }))
		.run(async ({ input, context, committed }) => {
			const version = await changePlan(
				context.db,
				input.organizationId,
				input.version,
				{ name: "business" },
			);
			if (version === null) {
				throw refuse("The plan changed since you read it. Review it again.", {
					reason: "conflict",
				});
			}
			return committed(null, version);
		}),
};
