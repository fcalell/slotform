import type { apiKey } from "@better-auth/api-key";
import type { oauthProvider } from "@better-auth/oauth-provider";
import { createMongoAbility } from "@casl/ability";
import { type RefusalReason, refuse } from "@slotform/api/operation";
import {
	type Credential,
	noSuch,
	type Operations,
} from "@slotform/api/procedure";
import { z } from "@slotform/api/schema";
import type { Operation } from "@slotform/api/types";
import { getTableName } from "@slotform/db/orm";
import { isAPIError } from "better-auth/api";
import type { betterAuth } from "better-auth/minimal";
import type { role as buildAcRole } from "better-auth/plugins/access";
import type { emailOTP } from "better-auth/plugins/email-otp";
import type { magicLink } from "better-auth/plugins/magic-link";
import type { DefaultOrganizationPlugin } from "better-auth/plugins/organization";
import { compileStatements, packAbility } from "../ability/index.ts";
import {
	organization as organizationScope,
	type Scope,
	type ScopeContext,
} from "../scope.ts";
import { publishAuthorityLoss } from "./authority.ts";
import { type RedirectInput, unsafeCallbackField } from "./callback-url.ts";
import { asCaller, type Caller } from "./caller.ts";
import { DEVICE_EXPIRES_MAX_DAYS, DEVICE_NAME_MAX } from "./devices.ts";
import { emailKey } from "./email-key.ts";
import type { OAuth } from "./oauth.ts";
import {
	ACCEPTED_INVITATION,
	ACTIVE_MEMBER,
	type AcceptedInvitation,
	type ActiveOrganization,
	CREATED_DEVICE,
	DEVICE,
	type Device,
	type Invitation,
	MEMBER_ORGANIZATION,
	OAUTH_CLIENT_PUBLIC,
	OAUTH_GRANT,
	OAUTH_REDIRECT,
	type OAuthClientPublic,
	type OAuthRedirect,
	ORGANIZATION,
	type RejectedInvitation,
	SESSION_VIEW,
	SIGNED_IN,
} from "./outputs.ts";
import type { AuthRateLimiter } from "./rate-limit.ts";
import { resolveGrants, type Tenancy } from "./tenancy.ts";

const CLIENT = { client: true } as const;

const DEVICES_MAX = 25;

type FullApi = ReturnType<
	typeof betterAuth<{
		plugins: [
			ReturnType<typeof emailOTP>,
			ReturnType<typeof magicLink>,
			ReturnType<typeof oauthProvider>,
			ReturnType<typeof apiKey>,
			DefaultOrganizationPlugin<{
				roles: Record<string, ReturnType<typeof buildAcRole>>;
			}>,
		];
	}>
>["api"];

export type InvitationApi = Pick<
	FullApi,
	"createInvitation" | "cancelInvitation"
>;

export type AuthOperations = Operations<
	{
		tenancy: Tenancy;
		oauth: OAuth;
		reqHeaders: Headers;
		resHeaders: Headers;
		credential?: Credential;
		auth: { api: FullApi };
		_rateLimiter?: AuthRateLimiter;
		_devMode?: boolean;
		_trustedOrigins?: readonly string[];
	},
	Record<string, readonly string[]>
>;

interface CallContext {
	reqHeaders: Headers;
	resHeaders: Headers;
}

interface CallOptions {
	headers: Headers;
	returnHeaders: true;
}

const REASONS: Record<number, Exclude<RefusalReason, "unknown" | "stale">> = {
	400: "invalid",
	401: "unauthenticated",
	403: "forbidden",
	404: "missing",
	429: "limited",
};

function refusal(error: unknown): unknown {
	if (!isAPIError(error)) return error;
	const reason = REASONS[error.statusCode];
	if (!reason) return error;
	const fieldErrors = (error.body as { fieldErrors?: unknown } | undefined)
		?.fieldErrors;
	const issues =
		typeof fieldErrors === "object" && fieldErrors !== null
			? Object.entries(fieldErrors).flatMap(([field, message]) =>
					typeof message === "string" ? [{ path: [field], message }] : [],
				)
			: [];
	return refuse(error.body?.message ?? error.message, { reason, issues });
}

async function callAuth<R>(
	context: CallContext,
	endpoint: (
		options: CallOptions,
	) => Promise<{ headers: Headers | undefined; response: R }>,
): Promise<R> {
	try {
		const { headers, response } = await endpoint({
			headers: context.reqHeaders,
			returnHeaders: true,
		});
		for (const cookie of headers?.getSetCookie() ?? []) {
			context.resHeaders.append("set-cookie", cookie);
		}
		return response;
	} catch (error) {
		throw refusal(error);
	}
}

/** Invites `email` to `organizationId` as the operation's caller (a member's session or an agent's grant), then runs `write` with the invitation and cancels it when `write` throws; the invitation mail goes out only once `write` succeeded. Better Auth's checks apply and a refusal is a `RefusalError`, as `auth.organization.invitations.create` answers it. */
export async function inviteMember(
	context: CallContext & {
		auth: { api: InvitationApi };
		user: Caller["user"];
		session: Caller["session"];
	},
	body: { email: string; role: string; organizationId: string },
	write: (invitation: Invitation) => Promise<unknown>,
): Promise<Invitation> {
	const { api } = context.auth;
	const deliveries: (() => unknown)[] = [];
	const invitation = await asCaller(
		{ user: context.user, session: context.session },
		async () => {
			const invitation = await callAuth<Invitation>(context, (options) =>
				api.createInvitation({ ...options, body }),
			);
			try {
				await write(invitation);
			} catch (error) {
				await callAuth(context, (options) =>
					api.cancelInvitation({
						...options,
						body: { invitationId: invitation.id },
					}),
				);
				throw error;
			}
			return invitation;
		},
		deliveries,
	);
	for (const send of deliveries) await send();
	return invitation;
}

async function limitEmail(
	context: {
		_rateLimiter?: AuthRateLimiter;
		_devMode?: boolean;
	},
	email: string,
): Promise<void> {
	const limiter = context._rateLimiter?.email;
	if (!limiter || context._devMode) return;
	const { success } = await limiter.limit({ key: emailKey(email) });
	if (!success) {
		throw refuse("Too many attempts. Try again later.", { reason: "limited" });
	}
}

function assertRedirects(
	context: { _trustedOrigins?: readonly string[] },
	input: RedirectInput,
): void {
	const field = unsafeCallbackField(input, context._trustedOrigins ?? []);
	if (field) {
		throw refuse("Use a path on this app or a URL on a trusted origin", {
			issues: [
				{
					path: [field],
					message: "Use a path on this app or a URL on a trusted origin",
				},
			],
		});
	}
}

const EMAIL = z.email();

const OAUTH_QUERY = z.string().min(1).optional();

function redirectOf(result: unknown): OAuthRedirect | null {
	const parsed = OAUTH_REDIRECT.safeParse(result);
	return parsed.success ? parsed.data : null;
}

function withOAuthQuery<T extends object>(
	body: T,
	oauthQuery: string | undefined,
) {
	return { ...body, oauth_query: oauthQuery };
}
const METADATA = z.record(z.string(), z.unknown());

export function sessionOperations(ops: AuthOperations) {
	return {
		session: ops
			.query({ expose: CLIENT, reads: ["session"] })
			.input(
				z.object({ disableCookieCache: z.boolean().optional() }).optional(),
			)
			.output(SESSION_VIEW)
			.run(({ input, context }) =>
				callAuth(context, (options) =>
					context.auth.api.getSession({
						...options,
						query: { disableCookieCache: input?.disableCookieCache },
					}),
				),
			),
		signOut: ops
			.mutation({ expose: CLIENT, writes: ["session"] })
			.run(({ context }) =>
				callAuth(context, (options) => context.auth.api.signOut(options)),
			),
		user: {
			update: ops
				.mutation({
					expose: CLIENT,
					auth: true,
					writes: ["session", "member"],
				})
				.input(
					z.object({
						name: z.string().min(1).optional(),
						image: z.string().nullable().optional(),
					}),
				)
				.run(({ input, context }) =>
					callAuth(context, (options) =>
						context.auth.api.updateUser({ ...options, body: input }),
					),
				),
		},
	};
}

export const OTP_LENGTH = 6;

const VERIFY_OTP_INPUT = z.object({
	email: EMAIL,
	otp: z.string().length(OTP_LENGTH),
	name: z.string().optional(),
	image: z.string().optional(),
});

export function emailOtpOperations(ops: AuthOperations) {
	return {
		sendOtp: ops
			.mutation({ expose: CLIENT })
			.input(z.object({ email: EMAIL }))
			.run(async ({ input, context }) => {
				await limitEmail(context, input.email);
				return callAuth(context, (options) =>
					context.auth.api.sendVerificationOTP({
						...options,
						body: { email: input.email, type: "sign-in" },
					}),
				);
			}),
		verifyOtp: ops
			.mutation({ expose: CLIENT, writes: ["session"] })
			.input(VERIFY_OTP_INPUT)
			.output(SIGNED_IN)
			.run(({ input, context }) =>
				callAuth(context, (options) =>
					context.auth.api.signInEmailOTP({ ...options, body: input }),
				),
			),
	};
}

export function emailOtpOauthOperations(ops: AuthOperations) {
	return {
		...emailOtpOperations(ops),
		verifyOtp: ops
			.mutation({ expose: CLIENT, writes: ["session"] })
			.input(VERIFY_OTP_INPUT.extend({ oauthQuery: OAUTH_QUERY }))
			.output(z.union([OAUTH_REDIRECT, SIGNED_IN]))
			.run(({ input: { oauthQuery, ...input }, context }) =>
				callAuth<
					Awaited<ReturnType<FullApi["signInEmailOTP"]>> | OAuthRedirect
				>(context, (options) =>
					context.auth.api.signInEmailOTP({
						...options,
						body: withOAuthQuery(input, oauthQuery),
					}),
				),
			),
	};
}

const MAGIC_LINK_INPUT = z.object({
	email: EMAIL,
	name: z.string().optional(),
	callbackURL: z.string().optional(),
	newUserCallbackURL: z.string().optional(),
	errorCallbackURL: z.string().optional(),
	metadata: METADATA.optional(),
});

export function magicLinkOperations(ops: AuthOperations) {
	return {
		magicLink: ops
			.mutation({ expose: CLIENT })
			.input(MAGIC_LINK_INPUT)
			.run(async ({ input, context }) => {
				assertRedirects(context, input);
				await limitEmail(context, input.email);
				return callAuth(context, (options) =>
					context.auth.api.signInMagicLink({ ...options, body: input }),
				);
			}),
	};
}

export function magicLinkOauthOperations(ops: AuthOperations) {
	return {
		magicLink: ops
			.mutation({ expose: CLIENT })
			.input(MAGIC_LINK_INPUT.extend({ oauthQuery: OAUTH_QUERY }))
			.output(OAUTH_REDIRECT.nullable())
			.run(async ({ input: { oauthQuery, ...input }, context }) => {
				assertRedirects(context, input);
				await limitEmail(context, input.email);
				return redirectOf(
					await callAuth(context, (options) =>
						context.auth.api.signInMagicLink({
							...options,
							body: withOAuthQuery(input, oauthQuery),
						}),
					),
				);
			}),
	};
}

function slugOf(name: string): string {
	return name
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

function slugFor(input: { name: string; slug?: string }): string {
	const slug = input.slug ?? slugOf(input.name);
	if (slug === "") {
		const message = "Choose an address: the name gives none.";
		throw refuse(message, { issues: [{ path: ["slug"], message }] });
	}
	return slug;
}

const ORGANIZATION_FIELDS = {
	name: z.string().min(1),
	slug: z.string().min(1),
	logo: z.string().nullable().optional(),
	metadata: METADATA.optional(),
};

const ORGANIZATION_ID = z.string().min(1);

const SET_ACTIVE_INPUT = z.object({
	organizationId: ORGANIZATION_ID.nullable().optional(),
	organizationSlug: z.string().min(1).optional(),
});

interface MemberContext {
	tenancy: Tenancy;
	user: { id: string };
	session: object;
}

async function asMember<R>(
	context: MemberContext,
	target: { organizationId?: string | null; organizationSlug?: string },
	run: () => Promise<R>,
): Promise<R> {
	const active = (context.session as { activeOrganizationId?: string | null })
		.activeOrganizationId;
	const id =
		target.organizationId === undefined ? active : target.organizationId;
	const found =
		target.organizationSlug !== undefined
			? await context.tenancy.bySlug(
					organizationScope,
					target.organizationSlug,
					undefined,
					context.user.id,
				)
			: typeof id === "string"
				? await context.tenancy.resolve(organizationScope, id, context.user.id)
				: true;
	if (!found) throw noSuch(organizationScope);
	return run();
}

export function organizationOperations(ops: AuthOperations) {
	return {
		organization: {
			list: ops
				.query({
					expose: CLIENT,
					auth: true,
					reads: ["organization", "member"],
				})
				.output(z.array(MEMBER_ORGANIZATION))
				.run(({ context }) => context.tenancy.organizations(context.user.id)),
			create: ops
				.mutation({
					expose: CLIENT,
					auth: true,
					writes: ["organization", "member", "session"],
				})
				.input(
					z.object({
						name: ORGANIZATION_FIELDS.name,
						slug: ORGANIZATION_FIELDS.slug.optional(),
						logo: ORGANIZATION_FIELDS.logo,
						metadata: ORGANIZATION_FIELDS.metadata,
						keepCurrentActiveOrganization: z.boolean().optional(),
					}),
				)
				.output(ORGANIZATION)
				.run(({ input, context }) =>
					callAuth(context, (options) =>
						context.auth.api.createOrganization({
							...options,
							body: { ...input, slug: slugFor(input) },
						}),
					),
				),
			update: ops
				.mutation({ expose: CLIENT, auth: true, writes: ["organization"] })
				.input(
					z.object({
						name: ORGANIZATION_FIELDS.name.optional(),
						slug: ORGANIZATION_FIELDS.slug.optional(),
						logo: ORGANIZATION_FIELDS.logo,
						metadata: ORGANIZATION_FIELDS.metadata,
						organizationId: ORGANIZATION_ID.optional(),
					}),
				)
				.run(({ input: { organizationId, ...data }, context }) =>
					asMember(context, { organizationId }, () =>
						callAuth(context, (options) =>
							context.auth.api.updateOrganization({
								...options,
								body: { data, organizationId },
							}),
						),
					),
				),
			delete: ops
				.mutation({
					expose: CLIENT,
					auth: true,
					writes: ["organization", "member", "session"],
				})
				.input(z.object({ organizationId: ORGANIZATION_ID }))
				.run(({ input, context }) =>
					asMember(context, input, () =>
						callAuth(context, (options) =>
							context.auth.api.deleteOrganization({ ...options, body: input }),
						),
					),
				),
			setActive: ops
				.mutation({ expose: CLIENT, auth: true, writes: ["session"] })
				.input(SET_ACTIVE_INPUT)
				.run(({ input, context }) =>
					asMember(context, input, () =>
						callAuth<ActiveOrganization | null>(context, (options) =>
							context.auth.api.setActiveOrganization({
								...options,
								body: input,
							}),
						),
					),
				),
			activeMember: ops
				.query({
					expose: CLIENT,
					auth: true,
					reads: ["member", "session"],
				})
				.output(ACTIVE_MEMBER)
				.run(({ context }) =>
					asMember(context, {}, () =>
						callAuth(context, (options) =>
							context.auth.api.getActiveMember(options),
						),
					),
				),
			members: {
				updateRole: ops
					.mutation({ expose: CLIENT, auth: true, writes: ["member"] })
					.input(
						z.object({
							memberId: z.string().min(1),
							role: z.string().min(1),
							organizationId: ORGANIZATION_ID.optional(),
						}),
					)
					.run(({ input, context }) =>
						asMember(context, input, () =>
							callAuth(context, (options) =>
								context.auth.api.updateMemberRole({ ...options, body: input }),
							),
						),
					),
				remove: ops
					.mutation({ expose: CLIENT, auth: true, writes: ["member"] })
					.input(
						z.object({
							memberIdOrEmail: z.string().min(1),
							organizationId: ORGANIZATION_ID.optional(),
						}),
					)
					.run(({ input, context }) =>
						asMember(context, input, () =>
							callAuth(context, (options) =>
								context.auth.api.removeMember({ ...options, body: input }),
							),
						),
					),
			},
			invitations: {
				create: ops
					.mutation({ expose: CLIENT, auth: true, writes: ["invitation"] })
					.input(
						z.object({
							email: EMAIL,
							role: z.string().min(1),
							organizationId: ORGANIZATION_ID.optional(),
							resend: z.boolean().optional(),
						}),
					)
					.run(({ input, context }) =>
						asMember(context, input, () =>
							callAuth<Invitation>(context, (options) =>
								context.auth.api.createInvitation({ ...options, body: input }),
							),
						),
					),
				cancel: ops
					.mutation({ expose: CLIENT, auth: true, writes: ["invitation"] })
					.input(z.object({ invitationId: z.string().min(1) }))
					.run(({ input, context }) =>
						callAuth<Invitation | null>(context, (options) =>
							context.auth.api.cancelInvitation({ ...options, body: input }),
						),
					),
				accept: ops
					.mutation({
						expose: CLIENT,
						auth: true,
						writes: ["invitation", "member", "organization", "session"],
					})
					.input(z.object({ invitationId: z.string().min(1) }))
					.output(ACCEPTED_INVITATION)
					.run(({ input, context }) =>
						callAuth<AcceptedInvitation>(context, (options) =>
							context.auth.api.acceptInvitation({ ...options, body: input }),
						),
					),
				reject: ops
					.mutation({ expose: CLIENT, auth: true, writes: ["invitation"] })
					.input(z.object({ invitationId: z.string().min(1) }))
					.run(({ input, context }) =>
						callAuth<RejectedInvitation>(context, (options) =>
							context.auth.api.rejectInvitation({ ...options, body: input }),
						),
					),
			},
		},
	};
}

export function setActiveOauthOperation(ops: AuthOperations) {
	return ops
		.mutation({ expose: CLIENT, auth: true, writes: ["session"] })
		.input(SET_ACTIVE_INPUT.extend({ oauthQuery: OAUTH_QUERY }))
		.output(OAUTH_REDIRECT.nullable())
		.run(({ input: { oauthQuery, ...input }, context }) =>
			asMember(context, input, async () =>
				redirectOf(
					await callAuth(context, (options) =>
						context.auth.api.setActiveOrganization({
							...options,
							body: withOAuthQuery(input, oauthQuery),
						}),
					),
				),
			),
		);
}

const ORGANIZATION_LOOKUP = z.object({ slug: z.string().min(1) });
const SCOPE_LOOKUP = z.object({
	slug: z.string().min(1),
	parentId: z.string().min(1),
});

function scopeReads(scope: Scope): string[] {
	const reads = ["member"];
	for (let level: Scope | undefined = scope; level; level = level.parent?.[0]) {
		reads.push(getTableName(level.table));
	}
	return reads.sort();
}

const PACKED_RULES = z.array(
	z.array(
		z
			.union([z.string(), z.literal([0, 1]), z.record(z.string(), z.unknown())])
			.optional(),
	),
);

export function orgRulesOperation(
	ops: AuthOperations,
	roles: Record<string, unknown>,
) {
	return ops
		.query({
			expose: CLIENT,
			auth: true,
			scope: organizationScope,
			reads: ["member"],
		})
		.output(z.object({ rules: PACKED_RULES }))
		.run(async ({ context }) => {
			const grants = resolveGrants(context.member.role, roles);
			const ability = createMongoAbility(compileStatements(grants));
			return { rules: packAbility(ability) };
		});
}

export type ScopeChain<S extends Scope> = {
	[K in Exclude<keyof ScopeContext<S>, "member"> & string as `${K}Id`]: string;
};

export type ScopeLookup<S extends Scope> = Operation<
	{ slug: string } | { slug: string; parentId: string },
	ScopeChain<S>
>;

function chainSchema<S extends Scope>(scope: S): z.ZodType<ScopeChain<S>> {
	const shape: Record<string, z.ZodString> = {};
	for (let tier: Scope | undefined = scope; tier; tier = tier.parent?.[0]) {
		shape[`${tier.name}Id`] = z.string();
	}
	const schema: z.ZodType = z.object(shape);
	return schema as z.ZodType<ScopeChain<S>>;
}

function chainOf<S extends Scope>(
	scope: S,
	found: ScopeContext<S>,
): ScopeChain<S> {
	const rows = found as Record<string, { id: string }>;
	const chain: Record<string, string> = {};
	for (let tier: Scope | undefined = scope; tier; tier = tier.parent?.[0]) {
		const row = rows[tier.name];
		if (row) chain[`${tier.name}Id`] = row.id;
	}
	return chain as ScopeChain<S>;
}

export function bySlugOperation<S extends Scope>(
	ops: AuthOperations,
	scope: S,
): ScopeLookup<S> {
	return ops
		.query({ expose: CLIENT, auth: true, reads: scopeReads(scope) })
		.input(scope.parent ? SCOPE_LOOKUP : ORGANIZATION_LOOKUP)
		.output(chainSchema(scope))
		.run(async ({ input, context }) => {
			const found = await context.tenancy.bySlug(
				scope,
				input.slug,
				"parentId" in input && typeof input.parentId === "string"
					? input.parentId
					: undefined,
				context.user.id,
			);
			if (!found) {
				throw noSuch(scope);
			}
			return chainOf(scope, found);
		});
}

export function oauthOperations(ops: AuthOperations) {
	return {
		oauth: {
			client: ops
				.query({ expose: CLIENT, auth: true })
				.input(z.object({ clientId: z.string().min(1) }))
				.output(OAUTH_CLIENT_PUBLIC)
				.run(({ input, context }) =>
					callAuth<OAuthClientPublic>(context, (options) =>
						context.auth.api.getOAuthClientPublic({
							...options,
							query: { client_id: input.clientId },
						}),
					),
				),
			consent: ops
				.mutation({ expose: CLIENT, auth: true, writes: ["oauthConsent"] })
				.use(interactive)
				.input(
					z.object({
						accept: z.boolean(),
						scope: z.string().optional(),
						oauthQuery: OAUTH_QUERY,
					}),
				)
				.output(OAUTH_REDIRECT)
				.run(({ input: { oauthQuery, ...input }, context }) =>
					callAuth(context, (options) =>
						context.auth.api.oauth2Consent({
							...options,
							body: withOAuthQuery(input, oauthQuery),
						}),
					),
				),
			grants: {
				list: ops
					.query({
						expose: CLIENT,
						auth: true,
						reads: ["oauthConsent", "oauthClient"],
					})
					.use(interactive)
					.output(z.array(OAUTH_GRANT))
					.run(({ context }) => context.oauth.listGrants(context.user.id)),
				revoke: ops
					.mutation({
						expose: CLIENT,
						auth: true,
						writes: ["oauthConsent"],
					})
					.use(interactive)
					.input(z.object({ id: z.string().min(1) }))
					.run(async ({ input, context }) => {
						if (!(await context.oauth.revokeGrant(input.id, context.user.id))) {
							throw refuse("No such grant", { reason: "missing" });
						}
					}),
			},
		},
	};
}

function interactive({ context }: { context: { credential?: Credential } }) {
	if (context.credential?.kind !== "browser") {
		throw refuse(
			"Manage devices and connected apps from a signed-in browser.",
			{
				reason: "forbidden",
			},
		);
	}
	return {};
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

const creating = new Map<string, Promise<unknown>>();

async function oneAtATime<T>(user: string, act: () => Promise<T>): Promise<T> {
	const mine = (creating.get(user) ?? Promise.resolve())
		.catch(() => {})
		.then(act);
	creating.set(user, mine);
	try {
		return await mine;
	} finally {
		if (creating.get(user) === mine) creating.delete(user);
	}
}

export function deviceOperations(ops: AuthOperations) {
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
				.run(({ input, context }) =>
					oneAtATime(context.user.id, async () => {
						const { apiKeys } = await callAuth(context, (options) =>
							context.auth.api.listApiKeys(options),
						);
						const now = Date.now();
						const live = apiKeys.filter(
							(row) => !row.expiresAt || row.expiresAt.getTime() > now,
						);
						if (live.length >= DEVICES_MAX) {
							throw refuse(
								`At most ${DEVICES_MAX} devices at once. Revoke one first.`,
							);
						}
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
				),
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
