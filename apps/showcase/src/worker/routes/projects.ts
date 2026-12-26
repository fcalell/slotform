import { mutation, query } from "virtual:slotform-operations";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";
import { and, desc, eq } from "@slotform/db/orm";
import { project } from "../../schema/index.ts";

const written = z.object({
	name: z.string().min(1),
	about: z.string(),
	stage: z.enum(["planned", "active", "done"]),
});

const shown = written.extend({ id: z.string(), changedAt: z.date() });

const of = z.object({ id: z.string() });

const missing = () =>
	refuse("The project does not exist.", { reason: "missing" });

export const projects = {
	list: query({ expose: { client: true }, auth: true, reads: ["project"] })
		.output(z.array(shown))
		.run(({ context }) =>
			context.db
				.select()
				.from(project)
				.where(eq(project.ownerId, context.user.id))
				.orderBy(desc(project.changedAt)),
		),

	get: query({
		expose: { client: true },
		auth: true,
		reads: ["project"],
		records: { project: "id" },
	})
		.input(of)
		.output(shown)
		.run(async ({ input, context }) => {
			const [found] = await context.db
				.select()
				.from(project)
				.where(
					and(eq(project.id, input.id), eq(project.ownerId, context.user.id)),
				);
			if (!found) throw missing();
			return found;
		}),

	create: mutation({
		expose: { client: true },
		auth: true,
		writes: ["project"],
	})
		.output(of)
		.run(async ({ context }) => {
			const id = crypto.randomUUID();
			await context.db.insert(project).values({
				id,
				ownerId: context.user.id,
				name: "New project",
				about: "",
				stage: "planned",
				changedAt: new Date(),
			});
			return { id };
		}),

	save: mutation({
		expose: { client: true },
		auth: true,
		writes: ["project"],
		records: { project: "id" },
	})
		.input(written.extend(of.shape))
		.run(async ({ input: { id, ...values }, context }) => {
			const saved = await context.db
				.update(project)
				.set({ ...values, changedAt: new Date() })
				.where(and(eq(project.id, id), eq(project.ownerId, context.user.id)))
				.returning({ id: project.id });
			if (saved.length === 0) throw missing();
		}),

	remove: mutation({
		expose: { client: true },
		auth: true,
		writes: ["project"],
		records: { project: "id" },
	})
		.input(of)
		.run(async ({ input, context }) => {
			const removed = await context.db
				.delete(project)
				.where(
					and(eq(project.id, input.id), eq(project.ownerId, context.user.id)),
				)
				.returning({ id: project.id });
			if (removed.length === 0) throw missing();
		}),
};
