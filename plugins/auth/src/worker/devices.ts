import { apiKey } from "@better-auth/api-key";
import { STILL_AUTHORIZED_PATH } from "@slotform/api/wire";
import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { DEVICE_KEY_LENGTH, DEVICE_KEY_PREFIX } from "./outputs.ts";

const RATE_LIMIT = { timeWindow: 60_000, maxRequests: 600 };

export const DEVICE_NAME_MAX = 40;

export const DEVICE_EXPIRES_MAX_DAYS = 365;

const BEARER = new RegExp(`^bearer\\s+(${DEVICE_KEY_PREFIX}\\S+)$`, "i");

export function deviceCredential(
	headers: Headers | undefined | null,
): string | null {
	const value = headers?.get("authorization")?.trim();
	return (value && BEARER.exec(value)?.[1]) || null;
}

const DEVICE_ENDPOINTS = new Set([
	"/get-session",
	STILL_AUTHORIZED_PATH,
	"/organization/list",
	"/organization/get-full-organization",
	"/organization/get-active-member",
	"/organization/list-members",
	"/organization/has-permission",
]);

const DEVICE_REFUSED = "DEVICE_CREDENTIAL_REFUSED";

const guard: BetterAuthPlugin = {
	id: "device-guard",
	hooks: {
		before: [
			{
				matcher: (ctx) =>
					deviceCredential(ctx.headers) !== null &&
					!DEVICE_ENDPOINTS.has(ctx.path ?? ""),
				handler: createAuthMiddleware(async () => {
					throw new APIError("FORBIDDEN", {
						code: DEVICE_REFUSED,
						message: "A device credential cannot call this endpoint.",
					});
				}),
			},
		],
	},
};

export function devicePlugins(): BetterAuthPlugin[] {
	return [
		guard,
		apiKey({
			defaultPrefix: DEVICE_KEY_PREFIX,
			defaultKeyLength: DEVICE_KEY_LENGTH,
			requireName: true,
			maximumNameLength: DEVICE_NAME_MAX,
			enableMetadata: false,
			enableSessionForAPIKeys: true,
			customAPIKeyGetter: (ctx) => deviceCredential(ctx.headers),
			rateLimit: { enabled: true, ...RATE_LIMIT },
			keyExpiration: {
				defaultExpiresIn: null,
				minExpiresIn: 1,
				maxExpiresIn: DEVICE_EXPIRES_MAX_DAYS,
			},
		}),
	];
}
