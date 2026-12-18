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

export type DbSettings = ResolvedDbOptions &
	(
		| { readonly dialect: "d1"; readonly persist: string }
		| { readonly dialect: "sqlite" }
	);
