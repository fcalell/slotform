import type { Act, ChosenCount } from "./descriptors.ts";
import type { ButtonAct } from "./roster/button.ts";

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
