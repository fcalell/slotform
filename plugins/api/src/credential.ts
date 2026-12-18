import {
	type CredentialKind,
	DEVICE_KEY_PREFIX,
	listenerName,
} from "./wire.ts";

/** A caller acting for someone: `user` and `session` are what operations read as `context.user` and `context.session`. An OAuth grant verifies one; an app establishes its own (an agent acting for its owner) and its policy decides what that caller may discover and run. */
export interface Identity {
	readonly user: unknown;
	readonly session: unknown;
}

/** The credential a request presented, established once by the api plugin per listener and request; a delegated credential carries an identity an OAuth grant verified or the app established. */
export type Credential =
	| {
			readonly kind: Exclude<CredentialKind, "delegated">;
			readonly listener: string | null;
	  }
	| {
			readonly kind: "delegated";
			readonly listener: string | null;
			readonly identity: Identity;
	  };

const DEVICE_BEARER = new RegExp(`^bearer\\s+${DEVICE_KEY_PREFIX}\\S+$`, "i");

export function credentialOf(
	headers: Headers,
	env: unknown,
	devMode: boolean,
): Credential {
	const listener = listenerName(env);
	if (DEVICE_BEARER.test(headers.get("authorization")?.trim() ?? "")) {
		return { kind: "device", listener };
	}
	if (headers.has("cookie")) return { kind: "browser", listener };
	return { kind: devMode ? "development" : "public", listener };
}

/** The credential of a caller the app established, for a direct call: `worker.call(operation, input, { context: { ...(await worker.jobContext(env)), credential: delegated(identity) } })`. */
export function delegated(
	identity: Identity,
	listener: string | null = null,
): Credential {
	return { kind: "delegated", listener, identity };
}

export function presented(
	credential: Credential,
	headers: Headers,
): Headers | null {
	if (credential.kind === "device") {
		return new Headers({ authorization: headers.get("authorization") ?? "" });
	}
	if (credential.kind !== "browser") return null;
	const own = new Headers(headers);
	own.delete("authorization");
	return own;
}
