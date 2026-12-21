import { definePolicy } from "@slotform/api/operation";
import { type Db, planOf } from "./plan.ts";

export default definePolicy<{ db: Db }>({
	revision: async ({ entity, id, context }) =>
		entity === "plan" && typeof id === "string"
			? (await planOf(context.db, id)).version
			: null,
});
