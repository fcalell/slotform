import { z } from "@slotform/api/schema";
import { and, type Database, eq } from "@slotform/db/orm";
import * as schema from "../schema/index.ts";

export type Db = Database<typeof schema>;

const { plan } = schema;

type Named = Pick<typeof plan.$inferSelect, "name">;

const UNWRITTEN = "initial";

export const planVersion = z
	.string()
	.regex(
		/^(?:initial|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/,
		"This is no plan version",
	);

export async function planOf(db: Db, organizationId: string) {
	const row = await db
		.select()
		.from(plan)
		.where(eq(plan.organizationId, organizationId))
		.get();
	return row ?? { organizationId, name: "team" as const, version: UNWRITTEN };
}

export async function changePlan(
	db: Db,
	organizationId: string,
	read: string,
	next: Named,
): Promise<string | null> {
	const version = crypto.randomUUID();
	const answer = { version: plan.version };
	const [written] =
		read === UNWRITTEN
			? await db
					.insert(plan)
					.values({ organizationId, ...next, version })
					.onConflictDoNothing()
					.returning(answer)
			: await db
					.update(plan)
					.set({ ...next, version })
					.where(
						and(
							eq(plan.organizationId, organizationId),
							eq(plan.version, read),
						),
					)
					.returning(answer);
	return written?.version ?? null;
}
