import axe from "axe-core";
import { clippedAway } from "./walk.ts";

// The axe pass the test run makes at each width, and `shoot` and `drive` too:
// docs/architecture/plugins/screens.md, "Axe".

// A screen is a page, so the document-level rules judge it: `region`, which the
// a11y addon turns off for components, and `target-size`, which axe leaves off.
const RULES = [
	{ id: "region", enabled: true },
	{ id: "target-size", enabled: true },
];

interface AxeException {
	rule: string;
	// The node the rule flagged is passed over where this holds of it.
	holds: (element: Element) => boolean;
	reason: string;
}

// The one place the run lets an axe rule pass over a node, each with its reason.
export const AXE_EXCEPTIONS: AxeException[] = [
	{
		rule: "target-size",
		holds: clippedAway,
		reason:
			"a target a clipping box hides entirely (a canvas node past the canvas's view, which stays focusable so a focused node pans in) cannot be pressed: WCAG 2.5.8 judges pointer targets, and axe measures its unclipped box under whatever draws there",
	},
];

const excepted = (rule: string, element: Element | undefined): boolean =>
	element !== undefined &&
	AXE_EXCEPTIONS.some((e) => e.rule === rule && e.holds(element));

// axe's violations on the page at `width`, one line each, less the nodes an
// exception passes over.
export async function axeAt(width: number): Promise<string[]> {
	axe.configure({ rules: RULES });
	const { violations } = await axe.run(document, { elementRef: true });
	return violations.flatMap(({ id, impact, help, nodes }) => {
		const judged = nodes.filter((node) => !excepted(id, node.element));
		if (judged.length === 0) return [];
		const named = judged
			.slice(0, 3)
			.map((node) => node.target.join(" "))
			.join(" | ");
		const more = judged.length > 3 ? ` and ${judged.length - 3} more` : "";
		return [`at ${width}px, axe ${id} (${impact}): ${help}: ${named}${more}`];
	});
}
