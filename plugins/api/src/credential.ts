import {
	type CredentialKind,
	DEVICE_KEY_PREFIX,
	listenerName,
} from "./wire.ts";

export interface Identity {
	readonly user: unknown;
	readonly session: unknown;
}

/** The credential a request presented, established once by the api plugin per listener and request; an MCP call carries the identity its grant verified. */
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

export function delegated(
	listener: string | null,
	identity: Identity,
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
