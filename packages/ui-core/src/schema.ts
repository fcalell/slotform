import { z } from "zod";
import { WORD_KEYS, type WordKey } from "./words.ts";

export const wordsSchema = z.strictObject(
	Object.fromEntries(
		WORD_KEYS.map((key) => [key, z.string().min(1)]),
	) as Record<WordKey, z.ZodString>,
);
