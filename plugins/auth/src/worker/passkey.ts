import { type PasskeyOptions, passkey } from "@better-auth/passkey";
import { listenerOrigin } from "@slotform/api/wire";
import type { BetterAuthPlugin } from "better-auth";
import type { passkey as definition } from "../schema/passkey-tables.ts";
import type { AnyTables } from "../schema/typed.ts";
import type { ResolvedAuthOptions } from "../types.ts";
import { isDevMode } from "./listener.ts";

interface BakedPasskey {
	rpID: string;
	rpName: string;
	origin: string | string[];
	devOrigin?: string[];
	authenticatorSelection?: Exclude<
		ResolvedAuthOptions["passkey"],
		false
	>["authenticatorSelection"];
}

function passkeyFor(
	passkey: BakedPasskey,
	env: Record<string, unknown>,
): PasskeyOptions {
	const { devOrigin, ...production } = passkey;
	if (devOrigin && isDevMode(env)) {
		return { ...production, rpID: "localhost", origin: devOrigin };
	}
	const own = listenerOrigin(env);
	if (own === null) return production;
	const host = new URL(own).hostname;
	const covered =
		host === production.rpID || host.endsWith(`.${production.rpID}`);
	const baked = Array.isArray(production.origin)
		? production.origin
		: [production.origin];
	return {
		...production,
		rpID: covered ? production.rpID : host,
		origin: [...new Set([...baked, own])],
	};
}

export function authPasskey(
	tables: AnyTables<typeof definition>,
	options: BakedPasskey,
) {
	return {
		tables,
		plugin: (env: Record<string, unknown>): BetterAuthPlugin =>
			passkey(passkeyFor(options, env)),
	};
}
