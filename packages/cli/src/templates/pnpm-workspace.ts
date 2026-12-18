import { isScalar, isSeq, parseDocument } from "yaml";
import { SLOTFORM_BUILDS } from "../lib/slotform-packages.ts";

const RELEASE_AGE_EXCLUDE = "minimumReleaseAgeExclude";
const SLOTFORM_SCOPE = "@slotform/*";

export function pnpmWorkspaceTemplate(existing: string | null): string {
	const doc = parseDocument(existing ?? "");
	for (const [dep, allowed] of Object.entries(SLOTFORM_BUILDS)) {
		const path = ["allowBuilds", dep];
		if (!doc.hasIn(path)) doc.setIn(path, allowed);
	}
	const excluded = doc.get(RELEASE_AGE_EXCLUDE, true);
	if (excluded === undefined) doc.set(RELEASE_AGE_EXCLUDE, [SLOTFORM_SCOPE]);
	else if (!isSeq(excluded))
		throw new Error(
			`pnpm-workspace.yaml: ${RELEASE_AGE_EXCLUDE} is not a list.`,
		);
	else if (
		!excluded.items.some(
			(item) => isScalar(item) && item.value === SLOTFORM_SCOPE,
		)
	)
		excluded.add(SLOTFORM_SCOPE);
	return String(doc);
}
