import type { RuntimePlugin } from "@slotform/cli/runtime";
import type { AnyD1Database, DrizzleD1Database } from "drizzle-orm/d1";
import { createClient } from "../d1/client.ts";
import { readOnly, WRITES } from "../read-only.ts";

const REFUSED = [...WRITES, "run", "transaction"];

export default function dbRuntime<
	TSchema extends Record<string, unknown> = Record<string, unknown>,
>(options: {
	binding: string;
	schema?: TSchema;
}): RuntimePlugin<"db", object, { db: DrizzleD1Database<TSchema> }> {
	const schema = (options.schema ?? {}) as TSchema;
	const binding = (env: unknown): unknown =>
		(env as Record<string, unknown>)[options.binding];
	return {
		name: "db",
		validateEnv(env: unknown) {
			const bound = binding(env);
			if (!bound) throw new Error(`Missing binding: ${options.binding}`);
			if (typeof (bound as Partial<AnyD1Database>).prepare !== "function")
				throw new Error(
					`The binding ${options.binding} is not a D1 database; name the d1_databases entry of wrangler.toml as db's \`binding\`.`,
				);
		},
		context(env) {
			return { db: createClient(binding(env) as AnyD1Database, schema) };
		},
		reading: ({ db }) => ({ db: readOnly(db, REFUSED) }),
	};
}
