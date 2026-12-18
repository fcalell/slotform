import { z } from "zod";

export const D1_PLACEHOLDER_ID = "YOUR_D1_DATABASE_ID";

export const dbOptionsSchema = z.object({
	databaseId: z.string().default(D1_PLACEHOLDER_ID),
	path: z.string().default("./data/app.sqlite"),
	migrations: z.string().default("./src/migrations"),
	binding: z.string().default("DB_MAIN"),
	fileVar: z.string().default("DB_FILE"),
});

export type DbOptions = z.input<typeof dbOptionsSchema>;

export type ResolvedDbOptions = z.output<typeof dbOptionsSchema>;

export type Dialect = "d1" | "sqlite";

export interface DbSettings extends ResolvedDbOptions {
	readonly dialect: Dialect;
}

export function dbSettings(
	options: ResolvedDbOptions,
	has: (plugin: string) => boolean,
): DbSettings {
	return { ...options, dialect: has("cloudflare") ? "d1" : "sqlite" };
}
