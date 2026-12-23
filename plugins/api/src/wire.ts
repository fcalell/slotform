export const DISCOVERY = "~operations";

export const SLOTFORM_REVISION_HEADER = "x-slotform-revision";
export const SLOTFORM_SUBMISSION_HEADER = "x-slotform-submission";
export const SLOTFORM_RESUME_HEADER = "x-slotform-resume";

/** The `_meta` keys of MCP: a listed tool carries the revision of its contract, and a call may carry back the revision it was made against and the id of the submission it belongs to. */
export const MCP_REVISION_META = "slotform/revision";
export const MCP_SUBMISSION_META = "slotform/submission";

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

export function listenerName(env: unknown): string | null {
	const value = (env as Record<string, unknown> | null | undefined)?.[
		LISTENER_ENV
	];
	return typeof value === "string" && value !== "" ? value : null;
}

export const DEVICE_KEY_PREFIX = "stk_";

/** The kind of credential a caller presented: a browser (or native) session cookie, a device key, access an MCP client holds by the user's grant, none, or none while the runtime runs in development. Only browser, device and delegated identify a caller. */
export type CredentialKind =
	"browser" | "device" | "delegated" | "public" | "development";

export const AUTHORITY_LOST_CHANNEL = "slotform:auth:authority-lost";

/** What the `auth` plugin publishes on `AUTHORITY_LOST_CHANNEL` (`node:diagnostics_channel`, in the server process) when access ends: a session or device key deleted (`sessionId` is the session's or the key's id), an MCP grant revoked or replaced (`grantRevision` is the revision that stopped working), a membership ended by removal, leaving or the organization's deletion, or an account deleted. Every connection and subscription it matches ends; access it does not match stays. */
export type AuthorityLoss =
	| {
			readonly kind: "session";
			readonly sessionId: string;
			readonly userId: string;
	  }
	| {
			readonly kind: "grant";
			readonly grantRevision: string;
			readonly userId: string;
			readonly organizationId: string;
	  }
	| {
			readonly kind: "membership";
			readonly userId: string;
			readonly organizationId: string;
	  }
	| { readonly kind: "account"; readonly userId: string };

export const STILL_AUTHORIZED_PATH = "/still-authorized";

export const CLIENT_BUILD_HEADER = "x-slotform-client-build";
export const CLIENT_PLATFORM_HEADER = "x-slotform-client-platform";
