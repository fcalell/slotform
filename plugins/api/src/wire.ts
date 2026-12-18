export const SLOTFORM_READS_HEADER = "x-slotform-reads";
export const SLOTFORM_WRITES_HEADER = "x-slotform-writes";

export const DISCOVERY = "~operations";

export const SLOTFORM_REVISION_HEADER = "x-slotform-revision";
export const SLOTFORM_SUBMISSION_HEADER = "x-slotform-submission";

export const SLOTFORM_EXPOSED_HEADERS = [
	SLOTFORM_READS_HEADER,
	SLOTFORM_WRITES_HEADER,
] as const;

export const ENTITY_NAME_RE = /^[A-Za-z0-9_.-]+$/;

export const ORG_RULES_PATH = ["auth", "orgRules"] as const;

declare const abilityMark: unique symbol;

/** The type alone that `packAbility` marks a packed rule set with: the ability's `[action, subject]` pairs, which `useAbility` and `ability` read to type the checks of the ability they rebuild. */
export interface AbilityMark<Tuple> {
	readonly [abilityMark]?: Tuple;
}

export const SCOPE_ROUTES_PATH = ["auth", "scope"] as const;

export const LISTENER_ENV = "SLOTFORM_LISTENER";
export const ORIGIN_ENV = "SLOTFORM_ORIGIN";

export function listenerOrigin(env: unknown): string | null {
	const value = (env as Record<string, unknown> | null | undefined)?.[
		ORIGIN_ENV
	];
	return typeof value === "string" && value !== "" ? value : null;
}
