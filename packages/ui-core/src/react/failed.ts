import type { Words } from "../tokens.ts";
import type { ReadPort } from "./port.ts";

/** The sentence a failed act or save reads as, by what its outcome proves: a refusal in the server's words, a decision still owed, a write whose result could not be shown, a reply that was lost, or nothing applied. */
export function failedSentence(
	port: ReadPort,
	words: Words,
	error: unknown,
): string {
	switch (port.outcome(error)) {
		case "refused":
			return port.refusal(error) ?? words.actFailed;
		case "decision":
			return words.actDecision;
		case "applied":
			return words.actApplied;
		case "unknown":
			return words.actUnknown;
		default:
			return words.actFailed;
	}
}
