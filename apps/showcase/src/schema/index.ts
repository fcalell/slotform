import { user } from "@slotform/auth/schema";
import { integer, sqliteTable, text } from "@slotform/db/orm";

export * from "@slotform/auth/schema";

export const project = sqliteTable("project", {
	id: text("id").primaryKey(),
	revision: text("revision").notNull(),
	ownerId: text("owner_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	name: text("name").notNull(),
	about: text("about").notNull(),
	stage: text("stage", { enum: ["planned", "active", "done"] }).notNull(),
	changedAt: integer("changed_at", { mode: "timestamp_ms" }).notNull(),
});
