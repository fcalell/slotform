import { apiKey, defaultKeyHasher } from "@better-auth/api-key";
import { STILL_AUTHORIZED_PATH } from "@slotform/api/wire";
import type { BetterAuthPlugin, DBAdapter } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { DEVICE_KEY_LENGTH, DEVICE_KEY_PREFIX } from "./outputs.ts";

const LOOKUPS = { max: 600, windowMs: 60_000 };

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

async function countLookup(adapter: DBAdapter, held: string): Promise<void> {
	const key = { field: "key", value: await defaultKeyHasher(held) };
	const now = new Date();
	const opened = new Date(now.getTime() - LOOKUPS.windowMs);
	const counted = await adapter.incrementOne({
		model: "apikey",
		where: [
			key,
			{ field: "lastRefillAt", operator: "gt", value: opened },
			{ field: "requestCount", operator: "lt", value: LOOKUPS.max },
		],
		increment: { requestCount: 1 },
	});
	if (counted) return;
	const row = await adapter.findOne<{ lastRefillAt: Date | null }>({
		model: "apikey",
		where: [key],
	});
	if (!row) return;
	const { lastRefillAt } = row;
	if (lastRefillAt !== null && lastRefillAt > opened)
		throw new APIError("TOO_MANY_REQUESTS", {
			code: "RATE_LIMITED",
			message: "This key asked too often. Try again in a minute.",
		});
	const started = await adapter.incrementOne({
		model: "apikey",
		where: [key, { field: "lastRefillAt", value: lastRefillAt }],
		increment: {},
		set: { requestCount: 1, lastRefillAt: now },
	});
	if (!started) await countLookup(adapter, held);
}

const guard: BetterAuthPlugin = {
	id: "device-guard",
	hooks: {
		before: [
			{
				matcher: (ctx) => deviceCredential(ctx.headers) !== null,
				handler: createAuthMiddleware(async (ctx) => {
					const held = deviceCredential(ctx.headers);
					if (held === null) return;
					if (!DEVICE_ENDPOINTS.has(ctx.path ?? ""))
						throw new APIError("FORBIDDEN", {
							code: DEVICE_REFUSED,
							message: "A device credential cannot call this endpoint.",
						});
					await countLookup(ctx.context.adapter, held);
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
			rateLimit: { enabled: false },
			keyExpiration: {
				defaultExpiresIn: null,
				minExpiresIn: 1,
				maxExpiresIn: DEVICE_EXPIRES_MAX_DAYS,
			},
		}),
	];
}
