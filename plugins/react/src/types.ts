import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { z } from "zod";

export const reactOptionsSchema = z
	.object({
		/** Render routes at build time with "static", or in the browser by default. */
		rendering: z.enum(["client", "static"]).optional(),
		routes: z
			.union([
				z.literal(false),
				z.object({
					dir: z.string().min(1, "dir cannot be empty").optional(),
				}),
			])
			.optional(),
		title: z.string().optional(),
		description: z.string().optional(),
		icon: z
			.union([z.string(), z.object({ light: z.string(), dark: z.string() })])
			.optional(),
		themeColor: z.string().optional(),
		lang: z.string().optional(),
	})
	.refine(
		(options) => options.rendering !== "static" || options.routes !== false,
		{
			message: "Static rendering requires file routes.",
			path: ["routes"],
		},
	);

export type ReactOptions = z.input<typeof reactOptionsSchema>;

export interface AppIcon {
	light: string;
	dark?: string;
}

export interface RouterOptions {
	autoCodeSplitting: boolean;
	routesDirectory: TsExpression;
	generatedRouteTree: TsExpression;
}

/** One named export of a module, as a generated file imports it. */
export interface NamedImport {
	/** The module specifier. */
	source: string;
	/** The export's name. */
	name: string;
}

export interface Mount {
	imports: TsImportSpec[];
	body: string;
}

export interface CodegenEntryPayload {
	imports: TsImportSpec[];
	mount: Mount | null;
}
