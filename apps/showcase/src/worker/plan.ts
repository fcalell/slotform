import { type Database, eq } from "@slotform/db/orm";
import * as schema from "../schema/index.ts";

export type Db = Database<typeof schema>;

export async function planOf(db: Db, organizationId: string) {
	const row = await db
		.select()
		.from(schema.plan)
		.where(eq(schema.plan.organizationId, organizationId))
		.get();
	return row ?? { organizationId, name: "team" as const, version: "0" };
}
