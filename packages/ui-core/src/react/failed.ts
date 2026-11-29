import type { Words } from "../tokens.ts";
import type { ReadPort } from "./port.ts";

export function failedSentence(
	port: ReadPort,
	words: Words,
	error: unknown,
): string {
	return port.refusal(error) ?? words.actFailed;
}
