import { z } from "zod";
import {
	BLANK_WORD_KEYS,
	BLANK_WORDS,
	type BlankWordKey,
	WORD_KEYS,
	type WordKey,
} from "./words.ts";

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
		BLANK_WORD_KEYS.map((key) => [key, blankWordSchema(key)]),
	) as Record<BlankWordKey, ReturnType<typeof blankWordSchema>>),
});
