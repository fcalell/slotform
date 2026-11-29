import { themeSchema, wordsSchema } from "@slotform/ui-core/schema";
import { z } from "zod";
import { isCssIdent, isCssSupportsExpression } from "./node/css-escape.ts";

export const cssImportSchema = z.union([
	z.string().min(1, "css @import url must be a non-empty string"),
	z.object({
		url: z.string().min(1, "css @import url must be a non-empty string"),
		layer: z
			.string()
			.optional()
			.refine(
				(v) => v === undefined || isCssIdent(v),
				"css @import layer(...) argument must be a CSS <ident>",
			),
		supports: z
			.string()
			.optional()
			.refine(
				(v) => v === undefined || isCssSupportsExpression(v),
				"css @import supports(...) argument must be a balanced parenthesized feature query without ';' / '{' / '}'",
			),
		source: z.literal("none").optional(),
	}),
]);

export type CssImport = z.input<typeof cssImportSchema>;

export const cssLayerSchema = z.object({
	name: z
		.string()
		.refine((v) => isCssIdent(v), "css @layer name must be a CSS <ident>"),
	content: z.string(),
});

export type CssLayer = z.input<typeof cssLayerSchema>;

const cssDeclarationsSchema = z.record(z.string(), z.string());

export const cssBlockSchema = z.discriminatedUnion("kind", [
	z.object({
		kind: z.literal("theme"),
		declarations: cssDeclarationsSchema,
	}),
	z.object({
		kind: z.literal("utility"),
		name: z.string(),
		declarations: cssDeclarationsSchema,
	}),
	z.object({
		kind: z.literal("variant"),
		name: z.string(),
		content: z.string(),
	}),
]);

export type CssBlock = z.input<typeof cssBlockSchema>;

export const cssSourceInlineSchema = z
	.string()
	.regex(
		/^[a-z0-9{},.:-]+$/,
		"css @source inline(...) pattern must be class characters and braces",
	);

export type CssSourceInline = z.input<typeof cssSourceInlineSchema>;

export interface CodegenAppCssPayload {
	imports: CssImport[];
	sources: CssSourceInline[];
	blocks: CssBlock[];
	layers: CssLayer[];
}

const fontEntrySchema = z.object({
	family: z.string(),
	specifier: z.string(),
	weight: z.string(),
	style: z.enum(["normal", "italic"]),
	fallback: z.object({
		family: z.string(),
		ascentOverride: z.string(),
		descentOverride: z.string(),
		lineGapOverride: z.string(),
		sizeAdjust: z.string(),
	}),
});

export type FontEntry = z.infer<typeof fontEntrySchema>;

export const reactUiOptionsSchema = z.object({
	fonts: z.array(fontEntrySchema).optional(),
	theme: themeSchema.optional(),
	words: wordsSchema.optional(),
});

export type ReactUiOptions = z.input<typeof reactUiOptionsSchema>;

export type { Theme } from "@slotform/ui-core/schema";
export type { Words } from "@slotform/ui-core/tokens";
