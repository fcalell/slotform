import { Unreached } from "../acts.ts";
import type { Words } from "../tokens.ts";
import type { ActOutcome, ReadPort } from "./port.ts";

/** What a rejection proves: its operation's outcome, and for a mutation an act sent, a reply that never came is `unknown`. */
export function outcomeOf(
	port: ReadPort,
	error: unknown,
	sent = false,
): ActOutcome | undefined {
	return port.outcome(error) ?? (sent ? "unknown" : undefined);
}

/** The sentence a failed act or save reads as, by what its outcome proves: a refusal in the server's words, a decision still owed, a write whose result could not be shown, a reply that was lost, a send that never left, or nothing applied. */
export function failedSentence(
	port: ReadPort,
	words: Words,
	error: unknown,
	sent = false,
): string {
	if (error instanceof Unreached) return words.actUnsent;
	switch (outcomeOf(port, error, sent)) {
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
