import { pgTable, text, timestamp } from "@slotform/db/orm/postgres";

export const examples = pgTable("examples", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});
