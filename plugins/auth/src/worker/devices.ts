import { apiKey, defaultKeyHasher } from "@better-auth/api-key";
import { z } from "@slotform/api/schema";
import { DEVICE_KEY_PREFIX, STILL_AUTHORIZED_PATH } from "@slotform/api/wire";
import { and, eq, gt, isNull, or, sql } from "@slotform/db/orm";
import type { BetterAuthPlugin, DBAdapter } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import type { devices as definition } from "../schema/devices-tables.ts";
import type { AnyTables } from "../schema/typed.ts";
import { DEVICE_KEY_LENGTH } from "../wire.ts";
import { publishAuthorityLoss } from "./authority.ts";
import {
	type AuthOperations,
	CLIENT,
	callAuth,
	interactive,
} from "./operations.ts";
import type { GuardedWrite, StoreTables } from "./store.ts";

const DEVICE = z.object({
	id: z.string(),
	name: z.string(),
	start: z.string(),
	createdAt: z.date(),
	expiresAt: z.date().nullable(),
	lastUsedAt: z.date().nullable(),
});

export type Device = z.infer<typeof DEVICE>;

const CREATED_DEVICE = z.object({ device: DEVICE, key: z.string() });

export type CreatedDevice = z.infer<typeof CREATED_DEVICE>;

const LOOKUPS = { max: 600, windowMs: 60_000 };

const DEVICE_NAME_MAX = 40;

const DEVICE_EXPIRES_MAX_DAYS = 365;

const BEARER = new RegExp(`^bearer\\s+(${DEVICE_KEY_PREFIX}\\S+)$`, "i");

function deviceCredential(headers: Headers | undefined | null): string | null {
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

function devicePlugins(): BetterAuthPlugin[] {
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

/** Hash a presented device key for a lookup against the stored key column. */
export const hashDeviceKey: (key: string) => Promise<string> = defaultKeyHasher;

type DeviceTables = AnyTables<typeof definition>;
const DEVICE_DISABLED_PATHS = [
	"/api-key/create",
	"/api-key/delete",
	"/api-key/delete-all-expired-api-keys",
	"/api-key/get",
	"/api-key/list",
	"/api-key/update",
	"/api-key/verify",
];

const DEVICES_MAX = 25;

function newDevice(
	{ apikey }: DeviceTables,
	user: StoreTables["user"],
	userId: string,
): GuardedWrite {
	const live = and(
		eq(apikey.referenceId, userId),
		or(isNull(apikey.expiresAt), gt(apikey.expiresAt, new Date())),
	);
	return {
		table: apikey,
		target: null,
		allowed: sql`(select count(*) from ${apikey} where ${live}) < ${sql.raw(String(DEVICES_MAX))}`,
		held: { table: user, where: eq(user.id, userId) },
		refused: () =>
			new APIError("BAD_REQUEST", {
				code: "DEVICE_LIMIT",
				message: `At most ${DEVICES_MAX} devices at once. Revoke one first.`,
			}),
	};
}

interface KeyRow {
	id: string;
	name: string | null;
	start: string | null;
	createdAt: Date;
	expiresAt: Date | null;
	lastRequest: Date | null;
}

function deviceOf(row: KeyRow): Device {
	return {
		id: row.id,
		name: row.name ?? "",
		start: row.start ?? "",
		createdAt: row.createdAt,
		expiresAt: row.expiresAt,
		lastUsedAt: row.lastRequest,
	};
}

const SECONDS_PER_DAY = 86_400;

export function deviceOperations(operations: unknown) {
	const ops = operations as AuthOperations<ReturnType<typeof apiKey>>;
	return {
		devices: {
			list: ops
				.query({ expose: CLIENT, auth: true, reads: ["apikey"] })
				.use(interactive)
				.output(z.array(DEVICE))
				.run(async ({ context }) => {
					const { apiKeys } = await callAuth(context, (options) =>
						context.auth.api.listApiKeys(options),
					);
					return apiKeys
						.map(deviceOf)
						.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
				}),
			create: ops
				.mutation({ expose: CLIENT, auth: true, writes: ["apikey"] })
				.use(interactive)
				.input(
					z.object({
						name: z.string().trim().min(1).max(DEVICE_NAME_MAX),
						expiresInDays: z
							.number()
							.int()
							.min(1)
							.max(DEVICE_EXPIRES_MAX_DAYS)
							.optional(),
					}),
				)
				.output(CREATED_DEVICE)
				.run(async ({ input, context }) => {
					const created = await callAuth(context, (options) =>
						context.auth.api.createApiKey({
							...options,
							body: {
								name: input.name,
								...(input.expiresInDays
									? { expiresIn: input.expiresInDays * SECONDS_PER_DAY }
									: {}),
							},
						}),
					);
					return { device: deviceOf(created), key: created.key };
				}),
			revoke: ops
				.mutation({ expose: CLIENT, auth: true, writes: ["apikey"] })
				.use(interactive)
				.input(z.object({ id: z.string().min(1) }))
				.run(async ({ input, context }) => {
					await callAuth(context, (options) =>
						context.auth.api.deleteApiKey({
							...options,
							body: { keyId: input.id },
						}),
					);
					publishAuthorityLoss({
						kind: "session",
						sessionId: input.id,
						userId: context.user.id,
					});
				}),
		},
	};
}

export function authDevices(tables: DeviceTables) {
	return {
		tables,
		plugins: devicePlugins,
		disabledPaths: DEVICE_DISABLED_PATHS,
		operations: deviceOperations,
		guard: (user: StoreTables["user"], userId: string) =>
			newDevice(tables, user, userId),
	};
}
