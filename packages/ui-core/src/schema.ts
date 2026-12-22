import { z } from "zod";
import {
	BLANK_WORD_KEYS,
	BLANK_WORDS,
	type BlankWordKey,
	COUNTED_WORD_KEYS,
	type CountedWord,
	type CountedWordKey,
	EDGE_TREATMENTS,
	ELEVATION_TREATMENTS,
	LABEL,
	LOADING_PAINTS,
	MODES,
	RADIUS_MAX,
	SIZE_MAX,
	SIZE_MIN,
	WORD_KEYS,
	type WordKey,
} from "./tokens.ts";

const loadingPaint = z.enum(LOADING_PAINTS);

const hue = z.number().min(0).lt(360);

export const themeSchema = z.strictObject({
	hue: z
		.strictObject({
			accent: hue.optional(),
			cast: hue.optional(),
		})
		.optional(),
	radius: z.number().int().min(0).max(RADIUS_MAX).optional(),
	edges: z.enum(EDGE_TREATMENTS).optional(),
	elevation: z.enum(ELEVATION_TREATMENTS).optional(),
	size: z.number().int().min(SIZE_MIN).max(SIZE_MAX).optional(),
	fonts: z
		.strictObject({
			sans: z.string().min(1).optional(),
			mono: z.string().min(1).optional(),
		})
		.optional(),
	defaultMode: z.enum(MODES).optional(),
	loading: z
		.strictObject({
			text: loadingPaint,
			figure: loadingPaint,
			id: loadingPaint,
		})
		.partial()
		.optional(),
});

export type Theme = z.input<typeof themeSchema>;
export type ParsedTheme = z.output<typeof themeSchema>;

const countedWordSchema = z.strictObject({
	one: z.string().min(1),
	other: z.string().min(1),
}) satisfies z.ZodType<CountedWord>;

function blankWordSchema(key: BlankWordKey) {
	const blanks: readonly string[] = BLANK_WORDS[key];
	return z
		.string()
		.refine((word) => blanks.every((blank) => word.includes(`{${blank}}`)), {
			message: `spells ${blanks.map((blank) => `{${blank}}`).join(" and ")}`,
		});
}

export const wordsSchema = z.strictObject({
	...(Object.fromEntries(
		WORD_KEYS.map((key) => [key, z.string().min(1)]),
	) as Record<WordKey, z.ZodString>),
	...(Object.fromEntries(
		COUNTED_WORD_KEYS.map((key) => [key, countedWordSchema]),
	) as Record<CountedWordKey, typeof countedWordSchema>),
	...(Object.fromEntries(
		BLANK_WORD_KEYS.map((key) => [key, blankWordSchema(key)]),
	) as Record<BlankWordKey, ReturnType<typeof blankWordSchema>>),
});

export function parseTheme(theme: Theme): ParsedTheme {
	const result = themeSchema.safeParse(theme);
	if (result.success) return result.data;
	const detail = result.error.issues
		.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
		.join("; ");
	throw new Error(`[${LABEL}] invalid theme: ${detail}`);
}
