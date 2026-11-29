import type { PasskeyOptions } from "@better-auth/passkey";
import { listenerOrigin } from "@slotform/api/wire";

export function appUrlOf(
	env: Record<string, unknown>,
	appUrlVar: string,
): string {
	return listenerOrigin(env) ?? (env[appUrlVar] as string);
}

export function isDevMode(env: Record<string, unknown>): boolean {
	return env.SLOTFORM_DEV === "1";
}

export interface BakedPasskey {
	rpID: string;
	rpName: string;
	origin: string | string[];
	devOrigin?: string[];
	authenticatorSelection?: PasskeyOptions["authenticatorSelection"];
}

export function passkeyFor(
	passkey: BakedPasskey,
	env: Record<string, unknown>,
): Omit<BakedPasskey, "devOrigin"> {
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
