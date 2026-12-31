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
