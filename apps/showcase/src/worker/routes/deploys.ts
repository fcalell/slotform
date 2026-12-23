import { mutation, query } from "virtual:slotform-operations";
import { refuse } from "@slotform/api/operation";
import { memberReport, selector, z } from "@slotform/api/schema";
import {
	deploy,
	found,
	page,
	previewMembers,
	previewQuery,
	previews,
	remove,
	removePreviews,
	start,
} from "../deploys.ts";
import { region, status } from "../schemas.ts";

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
	list: query({
		expose: { client: true },
		reads: ["deploys"],
		paginated: true,
	})
		.output(deploy)
		.run(({ input }) => page(input.cursor, input.limit)),

	get: query({ expose: { client: true }, reads: ["deploys"] })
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
		.run(({ input }) => {
			const row = found(input.id);
			if (!row) throw refuse("Not found", { reason: "missing" });
			return { ...row, notes: "", steps: [] };
		}),

	files: query({ expose: { client: true }, reads: ["deploys"] })
		.input(byId)
		.output(z.array(changedFile))
		.run(() => []),

	log: query({ expose: { client: true }, reads: ["deploys"] })
		.input(byId)
		.output(z.string())
		.run(() => ""),

	start: mutation({ expose: { client: true }, writes: ["deploys"] })
		.input(z.object({ branch: z.string().min(1) }))
		.output(deploy)
		.run(({ input }) => start(input.branch)),

	remove: mutation({ expose: { client: true }, writes: ["deploys"] })
		.input(byId)
		.run(({ input }) => {
			if (!remove(input.id)) throw refuse("Not found", { reason: "missing" });
		}),

	previews: query({
		expose: { client: true },
		reads: ["deploys"],
		selects: "deploys.removePreviews",
	}).run(() => previews()),

	removePreviews: mutation({
		expose: { client: true },
		writes: ["deploys"],
	})
		.input(z.object({ previews: selector(previewQuery) }))
		.output(memberReport)
		.run(async ({ input, chosen }) =>
			removePreviews(await chosen(input.previews, previewMembers)),
		),
};
