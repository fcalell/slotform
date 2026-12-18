import type { Act, ChosenCount, MemberReport } from "./descriptors.ts";
import type { ButtonAct } from "./roster/button.ts";
import { filled, type Words } from "./tokens.ts";

/** A kept failure line's text while nothing failed: a no-break space holds the line's height. */
export const NO_FAILURE = " ";

/** A chosen bar draws nothing while no row is ticked or none can be. */
export const chosenAbsent = (chosen: ChosenCount) =>
	chosen.count === 0 || chosen.of === 0;

/** How an act draws from its own emphasis, never its place: a `primary` act filled (`danger` where it is destructive), a destructive one in the danger hairline, a `quiet` one as words, any other a hairline peer. */
export function kindOf(
	act: Pick<Act, "destructive" | "quiet" | "primary">,
): ButtonAct {
	if (act.primary) return act.destructive ? "danger" : "primary";
	if (act.destructive) return "destructive";
	return act.quiet ? "quiet" : "secondary";
}

/** What a chosen bar's line says once an act over its members settled in part, from its report: the members done, those left untouched and those unknown; nothing when every member was done. */
export function reportSentence(
	words: Pick<Words, "chosenApplied" | "chosenUntouched" | "chosenUnknown">,
	report: MemberReport,
): string | undefined {
	if (report.untouched.length === 0 && report.unknown.length === 0)
		return undefined;
	const parts: [readonly string[], string][] = [
		[report.applied, words.chosenApplied],
		[report.untouched, words.chosenUntouched],
		[report.unknown, words.chosenUnknown],
	];
	return parts
		.filter(([members]) => members.length > 0)
		.map(([members, word]) => filled(word, { members: members.join(", ") }))
		.join(" ");
}
