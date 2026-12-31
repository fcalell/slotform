import { expo } from "@better-auth/expo";
import type { BetterAuthPlugin } from "better-auth";

export function authExpo(): BetterAuthPlugin {
	return expo();
}
