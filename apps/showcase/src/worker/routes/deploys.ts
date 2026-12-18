import { procedure } from "virtual:slotform-procedure";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";
import { region, status } from "../schemas.ts";

const deploy = z.object({
	id: z.string(),
	author: z.string(),
	message: z.string(),
	branch: z.string(),
	commit: z.string(),
	age: z.string(),
	state: status,
	environment: z.enum(["production", "preview"]),
	progress: z.number().min(0).max(1).optional(),
});

const step = z.object({
	id: z.string(),
	name: z.string(),
	state: status,
	took: z.string(),
	log: z.string(),
});

const changedFile = z.object({
	path: z.string(),
	before: z.string(),
	after: z.string(),
	mark: z.enum(["added", "dependencies", "generated"]).optional(),
});

const byId = z.object({ id: z.string() });

export const deploys = {
	list: procedure({
		expose: { client: true },
		reads: ["deploys"],
		paginated: true,
	})
		.output(deploy)
		.query(() => ({ data: [], nextCursor: null })),

	get: procedure({ expose: { client: true }, reads: ["deploys"] })
		.input(byId)
		.output(
			deploy.extend({
				description: z
					.object({ before: z.string(), after: z.string() })
					.optional(),
				notes: z.string(),
				region,
				steps: z.array(step),
			}),
		)
		.query(() => {
			throw refuse("Not found", { reason: "missing" });
		}),

	files: procedure({ expose: { client: true }, reads: ["deploys"] })
		.input(byId)
		.output(z.array(changedFile))
		.query(() => []),

	log: procedure({ expose: { client: true }, reads: ["deploys"] })
		.input(byId)
		.output(z.string())
		.query(() => ""),

	remove: procedure({ expose: { client: true }, writes: ["deploys"] })
		.input(byId)
		.mutation(() => undefined),

	removePreviews: procedure({
		expose: { client: true },
		writes: ["deploys"],
	}).mutation(() => undefined),
};
