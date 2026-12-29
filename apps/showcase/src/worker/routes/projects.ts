import {
	mutation,
	query,
	type WorkerContext,
} from "virtual:slotform-operations";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";
import { and, desc, eq } from "@slotform/db/orm";
import { project } from "../../schema/index.ts";

const written = z.object({
	name: z.string().min(1),
	about: z.string(),
	stage: z.enum(["planned", "active", "done"]),
});

const of = z.object({ id: z.string() });
const observed = of.extend({ revision: z.string().min(1) });
const shown = written.extend({ ...observed.shape, changedAt: z.date() });

const missing = () =>
	refuse("The project does not exist.", { reason: "missing" });

const owned = (id: string, owner: string) =>
	and(eq(project.id, id), eq(project.ownerId, owner));

async function changed(db: WorkerContext["db"], id: string, owner: string) {
	const [exists] = await db
		.select({ id: project.id })
		.from(project)
		.where(owned(id, owner));
	return exists
		? refuse("The project changed. Review it before saving or deleting.", {
				reason: "conflict",
			})
		: missing();
}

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
				.where(owned(input.id, context.user.id));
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
				revision: crypto.randomUUID(),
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
		revisionField: "revision",
	})
		.input(written.extend(observed.shape))
		.output(shown)
		.run(async ({ input: { id, revision, ...values }, context, committed }) => {
			const [saved] = await context.db
				.update(project)
				.set({
					...values,
					revision: crypto.randomUUID(),
					changedAt: new Date(),
				})
				.where(and(owned(id, context.user.id), eq(project.revision, revision)))
				.returning();
			if (!saved) throw await changed(context.db, id, context.user.id);
			return committed(saved, saved.revision);
		}),

	remove: mutation({
		expose: { client: true },
		auth: true,
		writes: ["project"],
		records: { project: "id" },
		revisionField: "revision",
	})
		.input(observed)
		.run(async ({ input: { id, revision }, context, committed }) => {
			const [removed] = await context.db
				.delete(project)
				.where(and(owned(id, context.user.id), eq(project.revision, revision)))
				.returning({ revision: project.revision });
			if (!removed) throw await changed(context.db, id, context.user.id);
			return committed(undefined, removed.revision);
		}),
};
