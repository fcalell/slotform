import { sqliteTable, text } from "@slotform/db/orm";

export * from "@slotform/auth/schema";
export * from "@slotform/auth/schema/organization";

export const plan = sqliteTable("plan", {
	organizationId: text("organization_id").primaryKey(),
	name: text("name", { enum: ["team", "business"] }).notNull(),
	version: text("version").notNull(),
});
