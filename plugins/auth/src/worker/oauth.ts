import { cimd } from "@better-auth/cimd";
import { defineRequestState } from "@better-auth/core/context";
import {
	createDpopReplayStore,
	createInsufficientScopeError,
	enforceDpopBinding,
	isDpopBindingError,
	parseAccessTokenAuthorization,
	verifyJwsAccessToken,
} from "@better-auth/core/oauth2";
import { mcp } from "@better-auth/mcp";
import type { oauthProvider } from "@better-auth/oauth-provider";
import {
	createResourceServerChallenge,
	getOAuthProviderState,
} from "@better-auth/oauth-provider";
import { refuse } from "@slotform/api/operation";
import type { RateLimitBinding } from "@slotform/api/procedure";
import { z } from "@slotform/api/schema";
import {
	and,
	desc,
	eq,
	type InferSelectModel,
	isNotNull,
	sql,
} from "@slotform/db/orm";
import type { BetterAuthPlugin } from "better-auth";
import {
	APIError,
	createAuthMiddleware,
	getSessionFromCtx,
	isAPIError,
} from "better-auth/api";
import { jwt } from "better-auth/plugins/jwt";
import type { user as userTable } from "../schema/index.ts";
import type { oauth as definition } from "../schema/oauth-tables.ts";
import type { AnyTables } from "../schema/typed.ts";
import {
	type MemberRow,
	type Membership,
	organization as organizationScope,
} from "../scope.ts";
import { AUTH_PREFIX, CLIENT_IP_HEADER } from "../wire.ts";
import { publishAuthorityLoss } from "./authority.ts";
import { fetchClientMetadataResource } from "./cimd-transport.ts";
import {
	type AuthOperations,
	CLIENT,
	callAuth,
	interactive,
	OAUTH_QUERY,
	setActiveOauthOperation,
	withOAuthQuery,
} from "./operations.ts";
import { OAUTH_REDIRECT } from "./outputs.ts";
import { tooManyRequests } from "./rate-limit.ts";
import { firstOf, type Store } from "./store.ts";
import {
	createTenancy,
	listOrganizations,
	type Tenancy,
	type TenancyStore,
} from "./tenancy.ts";

const OAUTH_CLIENT_PUBLIC = z.object({
	client_id: z.string(),
	client_name: z.string().optional(),
	client_uri: z.string().optional(),
	logo_uri: z.string().optional(),
	contacts: z.array(z.string()).optional(),
	tos_uri: z.string().optional(),
	policy_uri: z.string().optional(),
});

export type OAuthClientPublic = z.infer<typeof OAUTH_CLIENT_PUBLIC>;

const OAUTH_GRANT = z.object({
	id: z.string(),
	name: z.string(),
	uri: z.string().nullable(),
	organizationId: z.string().nullable(),
	scopes: z.array(z.string()),
	createdAt: z.date(),
});

export type OAuthGrant = z.infer<typeof OAUTH_GRANT>;

const MCP_RESOURCE_PATH = "/mcp";
const MCP_LOGIN_PAGE = "/sign-in";
const MCP_ORGANIZATION_PAGE = "/connect/organization";
const MCP_CONSENT_PAGE = "/connect/consent";

const MCP_SCOPE = "mcp";
const MCP_SCOPES = [MCP_SCOPE, "offline_access"] as const;

function scopesOf(stored: unknown): string[] {
	const scopes: unknown =
		typeof stored === "string" ? JSON.parse(stored) : stored;
	if (
		!Array.isArray(scopes) ||
		!scopes.every((scope) => typeof scope === "string")
	) {
		throw new Error("Stored scopes are not a list of strings");
	}
	return scopes;
}

const GRANT_CLAIM = "grant_revision";

const ORGANIZATION_NOT_RESOLVED = "ORGANIZATION_NOT_RESOLVED";

function organizationNotResolved(): APIError {
	return new APIError("FORBIDDEN", {
		code: ORGANIZATION_NOT_RESOLVED,
		message:
			"Choose an organization you are a member of; the one named is not available.",
	});
}

const CODE_EXPIRES_IN = 600;
const ACCESS_TOKEN_EXPIRES_IN = 3600;
const REFRESH_TOKEN_EXPIRES_IN = 2592000;
const REFRESH_TOKEN_REUSE_INTERVAL = 30;

function mcpResource(appUrl: string): string {
	return `${appUrl.replace(/\/+$/, "")}${MCP_RESOURCE_PATH}`;
}

function mcpIssuer(appUrl: string): string {
	return `${appUrl.replace(/\/+$/, "")}${AUTH_PREFIX}`;
}

export interface GrantAdapter {
	deleteMany(args: {
		model: string;
		where: { field: string; value: unknown; operator?: string }[];
	}): Promise<number>;
	findOne<T>(args: {
		model: string;
		where: { field: string; value: unknown }[];
	}): Promise<T | null>;
	findMany<T>(args: {
		model: string;
		where: { field: string; value: unknown }[];
	}): Promise<T[]>;
}

interface GrantFilter {
	clientId?: string;
	userId?: string;
	referenceId: string;
}

function grantWhere(filter: GrantFilter) {
	return [
		{ field: "referenceId", value: filter.referenceId },
		...(filter.clientId === undefined
			? []
			: [{ field: "clientId", value: filter.clientId }]),
		...(filter.userId === undefined
			? []
			: [{ field: "userId", value: filter.userId }]),
	];
}

async function deleteTokens(
	adapter: GrantAdapter,
	where: { field: string; value: unknown; operator?: string }[],
): Promise<void> {
	await adapter.deleteMany({ model: "oauthAccessToken", where });
	await adapter.deleteMany({ model: "oauthRefreshToken", where });
}

interface ConsentRef {
	revision: string | null;
	userId: string | null;
}

function grantEnded(consent: ConsentRef): void {
	if (!consent.revision || !consent.userId) return;
	publishAuthorityLoss({
		kind: "grant",
		grantRevision: consent.revision,
		userId: consent.userId,
	});
}

async function deleteGrants(
	adapter: GrantAdapter,
	filter: GrantFilter,
): Promise<number> {
	const where = grantWhere(filter);
	const ended = await adapter.findMany<ConsentRef>({
		model: "oauthConsent",
		where,
	});
	await deleteTokens(adapter, where);
	const removed = await adapter.deleteMany({ model: "oauthConsent", where });
	for (const consent of ended) grantEnded(consent);
	return removed;
}

type UserRow = InferSelectModel<typeof userTable>;

export interface VerifiedAgent {
	user: UserRow & { agent: true };
	session: {
		id: string;
		userId: string;
		activeOrganizationId: string | null;
		createdAt: Date;
		updatedAt: Date;
		expiresAt: Date;
		ipAddress: string | null;
		userAgent: string | null;
	};
	member: MemberRow | null;
	grant: {
		id: string;
		clientId: string;
		organizationId: string | null;
		scopes: string[];
	};
	tenancy: Tenancy | null;
}

/** How the app's organizations admit a member. */
export interface GrantOrganizations {
	roles: Record<string, unknown>;
	membership: Membership | null;
}

export interface OAuth {
	verify(request: Request): Promise<VerifiedAgent | Response>;
	revokeGrant(id: string, userId?: string): Promise<boolean>;
	listGrants(userId: string): Promise<OAuthGrant[]>;
}

interface AuthContextLike {
	adapter: GrantAdapter;
	internalAdapter: Parameters<typeof createDpopReplayStore>[0];
}

interface OAuthDeps {
	auth: {
		api: { getJwks(): Promise<unknown> };
		$context: Promise<unknown>;
	};
	store: TenancyStore;
	organizations: GrantOrganizations | null;
	appUrl: string;
	limiter?: RateLimitBinding;
}

const jwksCacheKeys = new WeakMap<object, object>();

const JOSE_CODE = /^ERR_J/;

function isTokenError(error: unknown): boolean {
	if (error instanceof TypeError) return true;
	return (
		error instanceof Error &&
		"code" in error &&
		typeof error.code === "string" &&
		JOSE_CODE.test(error.code)
	);
}

function unauthorized(message: string): APIError {
	return new APIError("UNAUTHORIZED", { message });
}

function createOAuth(tables: OAuthTables, deps: OAuthDeps): OAuth {
	const resource = mcpResource(deps.appUrl);
	const issuer = mcpIssuer(deps.appUrl);
	const client = deps.store.db as Store;
	const { organizations } = deps;
	const { oauthClient, oauthConsent } = tables;
	const { user: userTable, member: memberTable } = deps.store.tables;
	let cacheKey = jwksCacheKeys.get(deps.auth);
	if (!cacheKey) {
		cacheKey = {};
		jwksCacheKeys.set(deps.auth, cacheKey);
	}

	async function context(): Promise<AuthContextLike> {
		return (await deps.auth.$context) as AuthContextLike;
	}

	function challenge(error: unknown): Response {
		let failure = error;
		if (isDpopBindingError(error)) {
			failure = new APIError("UNAUTHORIZED", {
				message: error.message,
				error: error.code,
				error_description: error.message,
			});
		} else if (!isAPIError(error) && isTokenError(error)) {
			failure = unauthorized("invalid access token");
		}
		const answer = createResourceServerChallenge(failure, resource, {
			challengeScopes: [...MCP_SCOPES],
		});
		if (!answer) throw error;
		const headers = new Headers(answer.headers);
		headers.set("content-type", "application/json");
		return new Response(
			JSON.stringify({
				error:
					answer.statusCode === 403 ? "insufficient_scope" : "unauthorized",
			}),
			{ status: answer.statusCode, headers },
		);
	}

	async function verify(request: Request): Promise<VerifiedAgent | Response> {
		try {
			const authorization = parseAccessTokenAuthorization(
				request.headers.get("authorization"),
			);
			if (!authorization?.token) throw unauthorized("missing bearer token");
			if (authorization.scheme === "Unknown") {
				throw unauthorized("authorization scheme must be Bearer or DPoP");
			}
			const payload = await verifyJwsAccessToken(authorization.token, {
				jwksFetch: () =>
					deps.auth.api.getJwks() as Promise<{ keys: never[] } | undefined>,
				jwksCacheKey: cacheKey,
				verifyOptions: { issuer, audience: resource, typ: "at+jwt" },
			});
			const granted =
				typeof payload.scope === "string" ? payload.scope.split(" ") : [];
			if (!granted.includes(MCP_SCOPE)) {
				throw createInsufficientScopeError([MCP_SCOPE]);
			}
			const { internalAdapter } = await context();
			await enforceDpopBinding({
				payload,
				authorization,
				proofJwt: request.headers.get("dpop"),
				method: request.method,
				url: request.url,
				replayStore: createDpopReplayStore(internalAdapter),
			});

			const userId = payload.sub;
			const clientId = payload.azp;
			const referenceId = organizations ? payload.organization_id : userId;
			const revision = payload[GRANT_CLAIM];
			if (
				typeof userId !== "string" ||
				typeof clientId !== "string" ||
				typeof referenceId !== "string" ||
				typeof revision !== "string" ||
				typeof payload.iat !== "number" ||
				typeof payload.exp !== "number"
			) {
				throw unauthorized("access token claims are incomplete");
			}

			const consents = client
				.select({
					consent: oauthConsent,
					user: userTable,
					...(organizations && { member: memberTable }),
				})
				.from(oauthConsent)
				.innerJoin(userTable, eq(oauthConsent.userId, userTable.id));
			const row = await firstOf<{
				consent: { scopes: unknown };
				user: UserRow;
				member?: MemberRow;
			}>(
				(organizations
					? consents.innerJoin(
							memberTable,
							and(
								eq(memberTable.userId, userTable.id),
								eq(memberTable.organizationId, oauthConsent.referenceId),
							),
						)
					: consents
				)
					.where(
						and(
							eq(oauthConsent.userId, userId),
							eq(oauthConsent.clientId, clientId),
							eq(oauthConsent.referenceId, referenceId),
							eq(oauthConsent.revision, revision),
							organizations?.membership
								? sql`(${organizations.membership.where})`
								: undefined,
						),
					)
					.limit(1),
			);
			if (!row) throw unauthorized("grant not found");
			const organizationId = organizations ? referenceId : null;
			const consented = new Set(scopesOf(row.consent.scopes));
			const scopes = granted.filter((scope) => consented.has(scope));
			if (!scopes.includes(MCP_SCOPE)) {
				throw createInsufficientScopeError([MCP_SCOPE]);
			}
			if (deps.limiter) {
				const { success } = await deps.limiter.limit({ key: revision });
				if (!success) return tooManyRequests();
			}
			const issuedAt = new Date(payload.iat * 1000);
			return {
				user: { ...row.user, agent: true },
				session: {
					id: revision,
					userId: row.user.id,
					activeOrganizationId: organizationId,
					createdAt: issuedAt,
					updatedAt: issuedAt,
					expiresAt: new Date(payload.exp * 1000),
					ipAddress: request.headers.get(CLIENT_IP_HEADER),
					userAgent: request.headers.get("user-agent"),
				},
				member: row.member ?? null,
				grant: {
					id: revision,
					clientId,
					organizationId,
					scopes,
				},
				tenancy:
					organizations &&
					createTenancy(
						deps.store,
						organizations.roles,
						organizations.membership,
						referenceId,
					),
			};
		} catch (error) {
			return challenge(error);
		}
	}

	async function listGrants(userId: string): Promise<OAuthGrant[]> {
		const rows = (await client
			.select({
				revision: oauthConsent.revision,
				clientId: oauthClient.clientId,
				name: oauthClient.name,
				uri: oauthClient.uri,
				referenceId: oauthConsent.referenceId,
				scopes: oauthConsent.scopes,
				createdAt: oauthConsent.createdAt,
			})
			.from(oauthConsent)
			.innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
			.where(
				and(
					eq(oauthConsent.userId, userId),
					isNotNull(oauthConsent.referenceId),
					isNotNull(oauthConsent.revision),
					isNotNull(oauthConsent.createdAt),
				),
			)
			.orderBy(desc(oauthConsent.createdAt))) as {
			revision: string;
			clientId: string;
			name: string | null;
			uri: string | null;
			referenceId: string;
			scopes: unknown;
			createdAt: Date;
		}[];
		return rows.map((row) => ({
			id: row.revision,
			name: row.name ?? row.clientId,
			uri: row.uri,
			organizationId: organizations ? row.referenceId : null,
			scopes: scopesOf(row.scopes),
			createdAt: row.createdAt,
		}));
	}

	async function revokeGrant(id: string, userId?: string): Promise<boolean> {
		const removed = await firstOf<{
			clientId: string;
			userId: string | null;
			referenceId: string | null;
		}>(
			client
				.delete(oauthConsent)
				.where(
					and(
						eq(oauthConsent.revision, id),
						userId === undefined ? undefined : eq(oauthConsent.userId, userId),
					),
				)
				.returning({
					clientId: oauthConsent.clientId,
					userId: oauthConsent.userId,
					referenceId: oauthConsent.referenceId,
				}),
		);
		if (!removed?.referenceId || !removed.userId) return Boolean(removed);
		grantEnded({ revision: id, userId: removed.userId });
		const filter = {
			clientId: removed.clientId,
			userId: removed.userId,
			referenceId: removed.referenceId,
		};
		const { adapter } = await context();
		const replaced = await adapter.findOne({
			model: "oauthConsent",
			where: grantWhere(filter),
		});
		if (!replaced) await deleteTokens(adapter, grantWhere(filter));
		return true;
	}

	return { verify, revokeGrant, listGrants };
}

interface McpPluginsDeps {
	appUrl: string;
	store: TenancyStore;
	organizations: GrantOrganizations | null;
	context: () => Promise<{ adapter: GrantAdapter }>;
}

const chosenInRequest = defineRequestState(() => false);

const issuingClient = defineRequestState<string | null>(() => null);

function clientOfTokenRequest(
	body: unknown,
	authorization: string | null | undefined,
): string | null {
	const named = (body as { client_id?: unknown } | undefined)?.client_id;
	if (typeof named === "string" && named) return named;
	const basic = /^basic\s+(\S+)$/i.exec(authorization?.trim() ?? "")?.[1];
	if (!basic) return null;
	const [id] = atob(basic).split(":");
	return id ? decodeURIComponent(id) : null;
}

function promptWithConsent(existing: unknown): string {
	const kept =
		typeof existing === "string"
			? existing
					.split(" ")
					.filter((token) => token && token !== "none" && token !== "consent")
			: [];
	return [...kept, "consent"].join(" ");
}

function mcpPlugins(
	tables: OAuthTables,
	deps: McpPluginsDeps,
): {
	plugins: BetterAuthPlugin[];
	organizationHooks: {
		afterRemoveMember: (data: {
			member: { organizationId: string; userId: string };
		}) => Promise<void>;
		afterDeleteOrganization: (data: {
			organization: { id: string };
		}) => Promise<void>;
	};
} {
	const { oauthConsent } = tables;
	const client = deps.store.db as Store;
	const { organizations } = deps;
	const tenancy =
		organizations &&
		createTenancy(deps.store, organizations.roles, organizations.membership);
	const resource = mcpResource(deps.appUrl);

	const organizationsOf = (userId: string) =>
		listOrganizations(deps.store, organizations?.membership ?? null, userId);

	async function consentReference(
		userId: string,
		activeOrganizationId: unknown,
	): Promise<string> {
		if (!tenancy) return userId;
		if (typeof activeOrganizationId === "string" && activeOrganizationId) {
			if (
				await tenancy.resolve(organizationScope, activeOrganizationId, userId)
			) {
				return activeOrganizationId;
			}
			throw organizationNotResolved();
		}
		const reachable = await organizationsOf(userId);
		const only = reachable.length === 1 ? reachable[0] : undefined;
		if (only) return only;
		throw organizationNotResolved();
	}

	const provider = mcp({
		loginPage: MCP_LOGIN_PAGE,
		consentPage: MCP_CONSENT_PAGE,
		resource,
		scopes: [...MCP_SCOPES],
		advertisedMetadata: { scopes_supported: [...MCP_SCOPES] },
		grantTypes: ["authorization_code", "refresh_token"],
		codeExpiresIn: CODE_EXPIRES_IN,
		accessTokenExpiresIn: ACCESS_TOKEN_EXPIRES_IN,
		refreshTokenExpiresIn: REFRESH_TOKEN_EXPIRES_IN,
		refreshTokenReuseInterval: REFRESH_TOKEN_REUSE_INTERVAL,
		allowDynamicClientRegistration: false,
		allowUnauthenticatedClientRegistration: false,
		clientPrivileges: () => false,
		resourcePrivileges: () => false,
		customAccessTokenClaims: async ({ user, referenceId }) => {
			const clientId = await issuingClient.get();
			const consent =
				clientId && user?.id && referenceId
					? await firstOf<{ revision: string | null }>(
							client
								.select({ revision: oauthConsent.revision })
								.from(oauthConsent)
								.where(
									and(
										eq(oauthConsent.clientId, clientId),
										eq(oauthConsent.userId, user.id),
										eq(oauthConsent.referenceId, referenceId),
									),
								)
								.limit(1),
						)
					: undefined;
			return {
				...(organizations && { organization_id: referenceId }),
				[GRANT_CLAIM]: consent?.revision ?? null,
			};
		},
		postLogin: {
			page: MCP_ORGANIZATION_PAGE,
			shouldRedirect: async ({ user }) => {
				if (!organizations || (await chosenInRequest.get())) return false;
				return (await organizationsOf(user.id)).length !== 1;
			},
			consentReferenceId: ({ user, session }) =>
				consentReference(user.id, session.activeOrganizationId),
		},
	});

	const guards: BetterAuthPlugin = {
		id: "mcp-guards",
		hooks: {
			before: [
				{
					matcher: (ctx) => ctx.path === "/oauth2/token",
					handler: createAuthMiddleware(async (ctx) => {
						await issuingClient.set(
							clientOfTokenRequest(ctx.body, ctx.headers?.get("authorization")),
						);
					}),
				},
				{
					matcher: (ctx) => ctx.path === "/oauth2/authorize",
					handler: createAuthMiddleware(async (ctx) => {
						if ((ctx as { authorizeSettings?: unknown }).authorizeSettings) {
							return;
						}
						const post = (ctx.request?.method ?? ctx.method) === "POST";
						const source = (post ? ctx.body : ctx.query) as
							| Record<string, unknown>
							| undefined;
						const prompt = promptWithConsent(source?.prompt);
						return {
							context: post
								? { body: { ...source, prompt } }
								: { query: { ...source, prompt } },
						};
					}),
				},
				{
					matcher: (ctx) =>
						ctx.path === "/organization/set-active" &&
						typeof ctx.body?.oauth_query === "string",
					handler: createAuthMiddleware(async (ctx) => {
						const session = await getSessionFromCtx(ctx);
						if (!session || !tenancy) return;
						const body = ctx.body as {
							organizationId?: string | null;
							organizationSlug?: string;
						};
						const found =
							typeof body.organizationId === "string"
								? await tenancy.resolve(
										organizationScope,
										body.organizationId,
										session.user.id,
									)
								: body.organizationId === undefined &&
										typeof body.organizationSlug === "string"
									? await tenancy.bySlug(
											organizationScope,
											body.organizationSlug,
											undefined,
											session.user.id,
										)
									: null;
						if (!found) throw organizationNotResolved();
						await chosenInRequest.set(true);
					}),
				},
			],
			after: [
				{
					matcher: (ctx) =>
						ctx.path === "/oauth2/consent" && ctx.body?.accept === true,
					handler: createAuthMiddleware(async (ctx) => {
						if (isAPIError(ctx.context.returned)) return;
						const session = await getSessionFromCtx(ctx);
						const query = (await getOAuthProviderState())?.query;
						const clientId = new URLSearchParams(query).get("client_id");
						if (!session || !clientId) return;
						const referenceId = await consentReference(
							session.user.id,
							session.session.activeOrganizationId,
						);
						const filter = { clientId, userId: session.user.id, referenceId };
						const replaced = await (
							ctx.context.adapter as unknown as GrantAdapter
						).findMany<ConsentRef>({
							model: "oauthConsent",
							where: grantWhere(filter),
						});
						await client
							.update(oauthConsent)
							.set({ revision: crypto.randomUUID() })
							.where(
								and(
									eq(oauthConsent.clientId, clientId),
									eq(oauthConsent.userId, session.user.id),
									eq(oauthConsent.referenceId, referenceId),
								),
							);
						await deleteTokens(
							ctx.context.adapter as unknown as GrantAdapter,
							grantWhere(filter),
						);
						for (const consent of replaced) grantEnded(consent);
					}),
				},
				{
					matcher: (ctx) => ctx.path === "/organization/leave",
					handler: createAuthMiddleware(async (ctx) => {
						const left = ctx.context.returned as
							| { organizationId?: string; userId?: string }
							| undefined;
						if (isAPIError(left) || !left?.organizationId || !left.userId) {
							return;
						}
						await deleteGrants(ctx.context.adapter as unknown as GrantAdapter, {
							userId: left.userId,
							referenceId: left.organizationId,
						});
					}),
				},
			],
		},
	};

	return {
		plugins: [
			jwt({ disableSettingJwtHeader: true }),
			provider,
			cimd({
				fetchClientMetadataResource,
				metadataProfile: "mcp-2026-07-28",
			}),
			guards,
		],
		organizationHooks: {
			afterRemoveMember: async ({ member }) => {
				await deleteGrants((await deps.context()).adapter, {
					userId: member.userId,
					referenceId: member.organizationId,
				});
			},
			afterDeleteOrganization: async ({ organization }) => {
				await deleteGrants((await deps.context()).adapter, {
					referenceId: organization.id,
				});
			},
		},
	};
}

const MCP_DISABLED_PATHS = [
	"/token",
	"/oauth2/get-consent",
	"/oauth2/get-consents",
	"/oauth2/update-consent",
	"/oauth2/delete-consent",
];

export function oauthOperations(operations: unknown) {
	const ops = operations as AuthOperations<ReturnType<typeof oauthProvider>>;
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

type OAuthTables = AnyTables<typeof definition>;
export function authOAuth(tables: OAuthTables) {
	return {
		tables,
		plugins: (deps: McpPluginsDeps) => mcpPlugins(tables, deps),
		create: (deps: OAuthDeps) => createOAuth(tables, deps),
		disabledPaths: MCP_DISABLED_PATHS,
		operations: oauthOperations,
		setActive: setActiveOauthOperation,
	};
}
