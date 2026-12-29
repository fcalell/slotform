import { wordsSchema } from "@slotform/ui-core/schema";
import { z } from "zod";
import { hue } from "./ui/lib/theme.ts";

export const themeSchema = z.strictObject({
	/** The hue of the accent, in degrees. */
	accent: z.optional(hue),
	/** The mode of a person who has chosen none; without it, the one of their system. */
	mode: z.enum(["light", "dark"]).optional(),
});

export type Theme = z.input<typeof themeSchema>;
export type ThemeMode = Theme["mode"];

export const reactUiOptionsSchema = z.object({
	theme: themeSchema.optional(),
	words: wordsSchema.optional(),
});

export type ReactUiOptions = z.input<typeof reactUiOptionsSchema>;

export type { Words } from "@slotform/ui-core/words";
