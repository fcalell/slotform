import { expo } from "@better-auth/expo";
import { passkey } from "@better-auth/passkey";
import {
	ORG_RULES_PATH,
	type RateLimitBinding,
	SCOPE_ROUTES_PATH,
} from "@slotform/api/procedure";
import type { RuntimePlugin } from "@slotform/cli/runtime";
import type { BetterAuthPlugin } from "better-auth";
import { type BetterAuthOptions, betterAuth } from "better-auth/minimal";
import {
	role as buildAcRole,
	createAccessControl as createBetterAuthAccessControl,
} from "better-auth/plugins/access";
import { emailOTP } from "better-auth/plugins/email-otp";
import { magicLink } from "better-auth/plugins/magic-link";
import { organization } from "better-auth/plugins/organization";
import { defaultOrgRoles } from "../access.ts";
import type { SessionOf, SessionUser } from "../infer.ts";
import { tableNamesOf } from "../schema/sets.ts";
import {
	type Membership,
	organization as organizationScope,
	type Scope,
} from "../scope.ts";
import type {
	AuthCallbackPayloads,
	AuthUser,
	OtpType,
	ResolvedSocialProvider,
	SocialProviderName,
} from "../types.ts";
import {
	AUTH_PREFIX,
	CLIENT_IP_HEADER,
	OAUTH_DISCOVERY_PREFIXES,
} from "../types.ts";
import {
	type MemberAdapter,
	membershipLoss,
	publishAuthorityLoss,
	stillAuthorized,
} from "./authority.ts";
import { callerSession, deliver } from "./caller.ts";
import { authDatabase } from "./database.ts";
import { delivery, missingDeliveries } from "./deliveries.ts";
import { devicePlugins } from "./devices.ts";
import {
	appUrlOf,
	type BakedPasskey,
	isDevMode,
	passkeyFor,
} from "./listener.ts";
import {
	createOAuth,
	type GrantAdapter,
	type GrantOrganizations,
	mcpPlugins,
	type OAuth,
} from "./oauth.ts";
import {
	type AuthOperations,
	bySlugOperation,
	deviceOperations,
	emailOtpOauthOperations,
	emailOtpOperations,
	type InvitationApi,
	magicLinkOauthOperations,
	magicLinkOperations,
	OTP_LENGTH,
	oauthOperations,
	organizationOperations,
	orgRulesOperation,
	type ScopeLookup,
	sessionOperations,
	setActiveOauthOperation,
} from "./operations.ts";
import { type OwnershipAdapter, refuseStrandedOwnership } from "./ownership.ts";
import { type AuthRateLimiter, checkRateLimit } from "./rate-limit.ts";
import { refuseReservedSlug, reservedSlugCheck } from "./reserved-slugs.ts";
import { type PolicyAdapter, signUpPolicy } from "./sign-up-policy.ts";
import type { AuthStore } from "./store.ts";
import { createTenancy, type Tenancy } from "./tenancy.ts";

const DEVICE_DISABLED_PATHS = [
	"/api-key/create",
	"/api-key/delete",
	"/api-key/delete-all-expired-api-keys",
	"/api-key/get",
	"/api-key/list",
	"/api-key/update",
	"/api-key/verify",
];

const MCP_DISABLED_PATHS = [
	"/token",
	"/oauth2/get-consent",
	"/oauth2/get-consents",
	"/oauth2/update-consent",
	"/oauth2/delete-consent",
];

export { defaultKeyHasher as hashDeviceKey } from "@better-auth/api-key";
export type { BetterAuthPlugin } from "better-auth";
export {
	APIError,
	createAuthEndpoint,
	createAuthMiddleware,
	getSessionFromCtx,
	isAPIError,
} from "better-auth/api";
export { setSessionCookie } from "better-auth/cookies";
export { customSession } from "better-auth/plugins/custom-session";

export type { OtpType } from "../types.ts";
export type { OAuth, VerifiedAgent } from "./oauth.ts";
export {
	type AuthOperations,
	inviteMember,
	type ScopeChain,
	type ScopeLookup,
} from "./operations.ts";
export type {
	AcceptedInvitation,
	ActiveMember,
	ActiveOrganization,
	CreatedDevice,
	Device,
	Invitation,
	InvitationStatus,
	MemberOrganization,
	OAuthClientPublic,
	OAuthGrant,
	OAuthRedirect,
	OrganizationMember,
	RejectedInvitation,
	SessionView,
} from "./outputs.ts";
export type { AuthRateLimiter } from "./rate-limit.ts";
export type { Tenancy } from "./tenancy.ts";

export interface AuthCallbacks<TEnv = unknown> {
	sendOTP?(
		payload: AuthCallbackPayloads<TEnv>["sendOTP"],
	): void | Promise<void>;
	sendMagicLink?(
		payload: AuthCallbackPayloads<TEnv>["sendMagicLink"],
	): void | Promise<void>;
	sendInvitation?(
		payload: AuthCallbackPayloads<TEnv>["sendInvitation"],
	): void | Promise<void>;
	beforeDelete?(
		payload: AuthCallbackPayloads<TEnv>["beforeDelete"],
	): void | Promise<void>;
	sendDeleteVerification?(
		payload: AuthCallbackPayloads<TEnv>["sendDeleteVerification"],
	): void | Promise<void>;
	generateOTP?(
		payload: AuthCallbackPayloads<TEnv>["generateOTP"],
	): string | undefined;
	plugins?: BetterAuthPlugin[];
}

export interface AuthRuntimeInput {
	secretVar: string;
	appUrlVar: string;
	callbacks?: AuthCallbacks;
	sameSite?: "strict" | "lax" | "none";
	trustedOrigins?: string[];
	devTrustedOrigins?: string[];
	cookies?: { prefix?: string; domain?: string };
	session?: {
		expiresIn?: number;
		updateAge?: number;
		freshAge?: number;
	};
	user?: {
		deleteUser?: boolean;
	};
	organization?:
		| boolean
		| {
				statements?: Record<string, readonly string[]>;
				roles?: Record<string, Record<string, readonly string[]>>;
		  };
	signUp?: "open" | "closed";
	ownerVar?: string;
	emailOtp?: boolean;
	magicLink?: boolean;
	socialProviders?: Partial<Record<SocialProviderName, ResolvedSocialProvider>>;
	expo?: boolean;
	mcp?: boolean;
	devices?: boolean;
	passkey?: BakedPasskey;
	rateLimiter?: {
		ip: { binding: string };
		email: { binding: string };
		agent?: { binding: string };
	};
	reservedSlugs?: readonly string[];
	scopes?: Record<string, unknown>;
}

export type AuthApi = {
	getSession: (opts: { headers: Headers }) => Promise<{
		user: Record<string, unknown>;
		session: Record<string, unknown>;
	} | null>;
};

type TenancyContext<TOptions> = TOptions extends { organization: infer O }
	? O extends undefined | false
		? object
		: { tenancy: Tenancy }
	: object;

type OrganizationApi<TOptions> = TOptions extends { organization: infer O }
	? O extends undefined | false
		? object
		: InvitationApi
	: object;

/** With `devices: true`, the server issues a member a device key without a browser, as a host's own bootstrap does: the key is shown once, and `auth.devices.revoke` or deleting its row ends it. */
export type DeviceApi = {
	createApiKey: (opts: {
		body: { name: string; userId: string; expiresIn?: number };
	}) => Promise<{ id: string; key: string; name: string | null }>;
};

type DevicesApi<TOptions> = TOptions extends { devices: true }
	? DeviceApi
	: object;

type OAuthContext<TOptions> = TOptions extends { mcp: true }
	? { oauth: OAuth }
	: object;

export interface AuthInstance<
	TOptions extends AuthRuntimeInput = AuthRuntimeInput,
> {
	handler: (request: Request) => Promise<Response>;
	api: AuthApi & OrganizationApi<TOptions> & DevicesApi<TOptions>;
	$Infer: {
		Session: {
			user: SessionUser;
			session: SessionOf<TOptions>;
		};
	};
}

function appOrigin(url: unknown): string[] {
	try {
		return typeof url === "string" ? [new URL(url).origin] : [];
	} catch {
		return [];
	}
}

function trustedOriginsOf(
	options: Pick<AuthRuntimeInput, "trustedOrigins" | "devTrustedOrigins">,
	env: Record<string, unknown>,
): string[] {
	return [
		...(options.trustedOrigins ?? []),
		...(isDevMode(env) ? (options.devTrustedOrigins ?? []) : []),
	];
}

function ownerOf(
	env: Record<string, unknown>,
	options: AuthRuntimeInput,
): string {
	const name = options.ownerVar ?? "AUTH_OWNER_EMAIL";
	const owner = env[name];
	if (typeof owner !== "string" || owner === "") {
		throw new Error(
			`auth: \`signUp: "closed"\` admits the owner address, and \`${name}\` is not set.`,
		);
	}
	return owner;
}

function organizationRoles(options: AuthRuntimeInput): Record<string, unknown> {
	return typeof options.organization === "object" && options.organization.roles
		? options.organization.roles
		: defaultOrgRoles;
}

const grantOrganizations = (
	options: AuthRuntimeInput,
): GrantOrganizations | null =>
	options.organization
		? {
				roles: organizationRoles(options),
				membership: consumerMembership(options.scopes),
			}
		: null;

function buildAuth(
	env: Record<string, unknown>,
	db: object,
	store: AuthStore,
	options: AuthRuntimeInput,
) {
	const read = { db, tables: store.tables };
	const plugins: BetterAuthPlugin[] = [];
	let authContext: Promise<{ adapter: GrantAdapter }> | undefined;
	const mcpSetup = options.mcp
		? mcpPlugins({
				appUrl: appUrlOf(env, options.appUrlVar),
				store: read,
				organizations: grantOrganizations(options),
				context: () => {
					if (!authContext) throw new Error("auth: auth is not built");
					return authContext;
				},
			})
		: undefined;

	const policy =
		options.signUp === "closed"
			? signUpPolicy(
					{
						owner: ownerOf(env, options),
						invitations: Boolean(options.organization),
					},
					async () => (await authContext)?.adapter as unknown as PolicyAdapter,
				)
			: undefined;
	if (policy) plugins.push(policy.plugin);

	if (options.emailOtp !== false) {
		const sendOTP = delivery("sendOTP", options.callbacks, isDevMode(env));
		const serveCode =
			isDevMode(env) && typeof env.SLOTFORM_SERVE_CODE === "string"
				? env.SLOTFORM_SERVE_CODE
				: undefined;
		plugins.push(
			emailOTP({
				sendVerificationOTP: async ({ email, otp, type }) => {
					await sendOTP({ email, code: otp, type, env });
				},
				...(options.callbacks?.generateOTP || serveCode
					? {
							generateOTP: ({
								email,
								type,
							}: {
								email: string;
								type: OtpType;
							}) =>
								email === env.SLOTFORM_SERVE_EMAIL
									? serveCode
									: options.callbacks?.generateOTP?.({ email, type, env }),
						}
					: {}),
				otpLength: OTP_LENGTH,
				expiresIn: 300,
				allowedAttempts: 3,
			}),
		);
	}

	if (options.magicLink) {
		const sendMagicLink = delivery(
			"sendMagicLink",
			options.callbacks,
			isDevMode(env),
		);
		plugins.push(
			magicLink({
				sendMagicLink: async ({ email, url, token }) => {
					await sendMagicLink({ email, url, token, env });
				},
				expiresIn: 300,
				disableSignUp: false,
				storeToken: "hashed",
			}),
		);
	}

	if (options.organization) {
		const sendInvitation = delivery(
			"sendInvitation",
			options.callbacks,
			isDevMode(env),
		);
		const orgConfig =
			typeof options.organization === "object" ? options.organization : {};
		const ac = orgConfig.statements
			? createBetterAuthAccessControl(orgConfig.statements)
			: undefined;
		const grantsByRole: Record<
			string,
			Record<string, readonly string[]>
		> = orgConfig.roles ?? defaultOrgRoles;
		const reserved = new Set(options.reservedSlugs ?? []);
		const membership = membershipLoss(
			async () => (await authContext)?.adapter as unknown as MemberAdapter,
		);
		const grants = mcpSetup?.organizationHooks;
		plugins.push(
			reservedSlugCheck(reserved),
			callerSession,
			membership.plugin,
			organization({
				organizationHooks: {
					beforeCreateOrganization: async ({ organization }) =>
						refuseReservedSlug(reserved, organization.slug),
					beforeUpdateOrganization: async ({ organization }) =>
						refuseReservedSlug(reserved, organization.slug),
					beforeDeleteOrganization: membership.beforeDeleteOrganization,
					afterRemoveMember: async (data) => {
						await grants?.afterRemoveMember(data);
						await membership.afterRemoveMember(data);
					},
					afterDeleteOrganization: async (data) => {
						await grants?.afterDeleteOrganization(data);
						await membership.afterDeleteOrganization(data);
					},
				},
				ac,
				roles: Object.fromEntries(
					Object.entries(grantsByRole).map(([name, grants]) => [
						name,
						buildAcRole(grants),
					]),
				),
				async sendInvitationEmail(data) {
					await deliver(() =>
						sendInvitation({
							invitationId: data.id,
							email: data.email,
							role: data.role,
							organization: {
								id: data.organization.id,
								name: data.organization.name,
								slug: data.organization.slug,
							},
							inviter: {
								id: data.inviter.user.id,
								name: data.inviter.user.name,
								email: data.inviter.user.email,
							},
							env,
						}),
					);
				},
			}),
		);
	}

	if (options.expo) {
		plugins.push(expo());
	}

	if (options.passkey) {
		plugins.push(passkey(passkeyFor(options.passkey, env)));
	}

	if (mcpSetup) plugins.push(...mcpSetup.plugins);

	if (options.devices) plugins.push(...devicePlugins());

	const tenancy = options.organization
		? createTenancy(
				read,
				organizationRoles(options),
				consumerMembership(options.scopes),
			)
		: null;
	plugins.push(
		stillAuthorized(tenancy ? (userId) => tenancy.organizations(userId) : null),
	);

	plugins.push(...(options.callbacks?.plugins ?? []));

	const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {};
	const google = options.socialProviders?.google;
	if (google) {
		socialProviders.google = {
			clientId: env[google.clientIdVar] as string,
			clientSecret: env[google.clientSecretVar] as string,
		};
	}
	const apple = options.socialProviders?.apple;
	if (apple) {
		socialProviders.apple = {
			clientId: env[apple.clientIdVar] as string,
			clientSecret: env[apple.clientSecretVar] as string,
			appBundleIdentifier: apple.appBundleIdentifier,
		};
	}
	const socialProvidersOption =
		Object.keys(socialProviders).length > 0 ? socialProviders : undefined;

	const devOrigins = isDevMode(env) ? (options.devTrustedOrigins ?? []) : [];
	const trustedOrigins = trustedOriginsOf(options, env);
	const sameSite = devOrigins.length > 0 ? "none" : options.sameSite;

	const instance = betterAuth({
		baseURL: appUrlOf(env, options.appUrlVar),
		secret: env[options.secretVar] as string,
		trustedOrigins,
		socialProviders: socialProvidersOption,
		database: authDatabase(db, store, {
			...(db as { _?: { fullSchema?: Record<string, unknown> } })._?.fullSchema,
			...Object.fromEntries(
				tableNamesOf(options).map((name) => [
					name,
					Reflect.get(store.tables, name),
				]),
			),
		}),
		advanced: {
			cookiePrefix: options.cookies?.prefix,
			crossSubDomainCookies: options.cookies?.domain
				? { enabled: true, domain: options.cookies.domain }
				: undefined,
			defaultCookieAttributes: sameSite
				? {
						sameSite,
						secure: sameSite === "none",
					}
				: undefined,
			ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
		},
		session: {
			expiresIn: options.session?.expiresIn,
			updateAge: options.session?.updateAge,
			freshAge: options.session?.freshAge,
			cookieCache: options.expo
				? { enabled: false }
				: { enabled: true, maxAge: 300 },
		},
		user: options.user
			? {
					deleteUser: options.user.deleteUser
						? {
								enabled: true,
								beforeDelete: async (user, request) => {
									if (options.organization) {
										await refuseStrandedOwnership(
											(await authContext)
												?.adapter as unknown as OwnershipAdapter,
											(user as AuthUser).id,
										);
									}
									await options.callbacks?.beforeDelete?.({
										user: user as AuthUser,
										request,
										env,
									});
								},
								...(options.callbacks?.sendDeleteVerification
									? {
											sendDeleteAccountVerification: async (data: {
												user: unknown;
												url: string;
												token: string;
											}) => {
												await options.callbacks?.sendDeleteVerification?.({
													user: data.user as AuthUser,
													url: data.url,
													token: data.token,
													env,
												});
											},
										}
									: {}),
							}
						: undefined,
				}
			: undefined,
		databaseHooks: {
			user: {
				...(policy
					? {
							create: {
								before: policy.beforeCreate,
								after: policy.afterCreate,
							},
						}
					: {}),
				delete: {
					before: async (row) => {
						const { adapter } = await instance.$context;
						await adapter.delete({
							model: "user",
							where: [{ field: "id", value: row.id }],
						});
					},
					after: async (row) =>
						publishAuthorityLoss({ kind: "account", userId: row.id }),
				},
			},
			session: {
				delete: {
					after: async (row) =>
						publishAuthorityLoss({
							kind: "session",
							sessionId: row.id,
							userId: row.userId,
						}),
				},
			},
		},
		plugins,
		...(options.mcp || options.devices
			? {
					disabledPaths: [
						...(options.mcp ? MCP_DISABLED_PATHS : []),
						...(options.devices ? DEVICE_DISABLED_PATHS : []),
					],
				}
			: {}),
	});
	authContext = instance.$context as unknown as Promise<{
		adapter: GrantAdapter;
	}>;
	return instance;
}

function consumerScopes(module: Record<string, unknown> | undefined): Scope[] {
	const scopes = [...new Set(Object.values(module ?? {}))].filter(
		(value): value is Scope =>
			typeof value === "object" &&
			value !== null &&
			"name" in value &&
			"table" in value &&
			"parent" in value,
	);
	const names = new Set<string>();
	for (const scope of scopes) {
		if (names.has(scope.name)) {
			throw new Error(
				`auth: two scopes are named "${scope.name}"; scope names are unique.`,
			);
		}
		names.add(scope.name);
	}
	return scopes;
}

function consumerMembership(
	module: Record<string, unknown> | undefined,
): Membership | null {
	const declared = Object.entries(module ?? {}).filter(
		(entry): entry is [string, Membership] =>
			typeof entry[1] === "object" &&
			entry[1] !== null &&
			"kind" in entry[1] &&
			entry[1].kind === "membership",
	);
	const distinct = [...new Set(declared.map(([, membership]) => membership))];
	if (distinct.length > 1) {
		const names = distinct
			.map((membership) => {
				const [name] = declared.find(([, found]) => found === membership) ?? [];
				return `"${name}"`;
			})
			.join(", ");
		throw new Error(
			`auth: the scopes module exports ${distinct.length} memberships (${names}); export one defineMembership.`,
		);
	}
	return distinct[0] ?? null;
}

type ScopeLookups<TOptions> = {
	organization: ScopeLookup<typeof organizationScope>;
} & (TOptions extends { scopes: infer M }
	? {
			[K in keyof M as M[K] extends Scope<infer N, unknown, infer Slug>
				? Slug extends null
					? never
					: N
				: never]: M[K] extends Scope ? ScopeLookup<M[K]> : never;
		}
	: Record<never, never>);

type WithOrganization<TOptions, T> = TOptions extends { organization: infer O }
	? O extends undefined | false
		? Record<never, never>
		: T
	: Record<never, never>;
type WithEmailOtp<TOptions, T> = TOptions extends { emailOtp: false }
	? Record<never, never>
	: T;
type WithMagicLink<TOptions, T> = TOptions extends { magicLink: true }
	? T
	: Record<never, never>;

type WithMcp<TOptions, T> = TOptions extends { mcp: true }
	? T
	: Record<never, never>;
type IfMcp<TOptions, Mcp, Plain> = TOptions extends { mcp: true } ? Mcp : Plain;
type Swap<Base, Over> = Omit<Base, keyof Over> & Over;

type SignInRoutes<TOptions> = WithEmailOtp<
	TOptions,
	{
		signIn: IfMcp<
			TOptions,
			ReturnType<typeof emailOtpOauthOperations>,
			ReturnType<typeof emailOtpOperations>
		>;
	}
> &
	WithMagicLink<
		TOptions,
		{
			signIn: IfMcp<
				TOptions,
				ReturnType<typeof magicLinkOauthOperations>,
				ReturnType<typeof magicLinkOperations>
			>;
		}
	>;

type OrganizationOperations<TOptions> = IfMcp<
	TOptions,
	{
		organization: Swap<
			ReturnType<typeof organizationOperations>["organization"],
			{ setActive: ReturnType<typeof setActiveOauthOperation> }
		>;
	},
	ReturnType<typeof organizationOperations>
>;

type OrganizationRoutes<TOptions> = WithOrganization<
	TOptions,
	OrganizationOperations<TOptions> & {
		orgRules: ReturnType<typeof orgRulesOperation>;
		scope: {
			[N in keyof ScopeLookups<TOptions>]: {
				bySlug: ScopeLookups<TOptions>[N];
			};
		};
	}
>;

type DeviceRoutes<TOptions> = TOptions extends { devices: true }
	? ReturnType<typeof deviceOperations>
	: Record<never, never>;

type OAuthRoutes<TOptions> = WithMcp<
	TOptions,
	ReturnType<typeof oauthOperations>
>;

type AuthRoutes<TOptions> = {
	auth: ReturnType<typeof sessionOperations> &
		SignInRoutes<TOptions> &
		OrganizationRoutes<TOptions> &
		OAuthRoutes<TOptions> &
		DeviceRoutes<TOptions>;
};

export function authRuntimeOn<TOptions extends AuthRuntimeInput>(
	store: AuthStore,
	options: TOptions,
): RuntimePlugin<
	"auth",
	object,
	{
		auth: AuthInstance<TOptions>;
		_rateLimiter?: AuthRateLimiter;
	} & TenancyContext<TOptions> &
		OAuthContext<TOptions>,
	AuthRoutes<TOptions>
> {
	const roles = organizationRoles(options);
	const instances = new WeakMap<object, ReturnType<typeof buildAuth>>();
	const scopes = consumerScopes(options.scopes);
	const membership = consumerMembership(options.scopes);

	const missing = missingDeliveries(options, options.callbacks);

	return {
		name: "auth",
		dependsOn: ["db"],
		readiness: () => missing,
		routes(operations: unknown) {
			const ops = operations as AuthOperations;

			const emailOtp = options.mcp
				? emailOtpOauthOperations
				: emailOtpOperations;
			const magicLink = options.mcp
				? magicLinkOauthOperations
				: magicLinkOperations;
			const signIn = {
				...(options.emailOtp === false ? {} : emailOtp(ops)),
				...(options.magicLink ? magicLink(ops) : {}),
			};
			const signInRoutes = (
				Object.keys(signIn).length > 0 ? { signIn } : {}
			) as SignInRoutes<TOptions>;
			const organizationRoutes = (
				options.organization
					? {
							...(options.mcp
								? {
										organization: {
											...organizationOperations(ops).organization,
											setActive: setActiveOauthOperation(ops),
										},
									}
								: organizationOperations(ops)),
							[ORG_RULES_PATH[1]]: orgRulesOperation(ops, roles),
							[SCOPE_ROUTES_PATH[1]]: Object.fromEntries(
								[organizationScope, ...scopes]
									.filter((scope) => scope.slug !== null)
									.map((scope) => [
										scope.name,
										{ bySlug: bySlugOperation(ops, scope) },
									]),
							),
						}
					: {}
			) as OrganizationRoutes<TOptions>;

			const oauthRoutes = (
				options.mcp ? oauthOperations(ops) : {}
			) as OAuthRoutes<TOptions>;

			const deviceRoutes = (
				options.devices ? deviceOperations(ops) : {}
			) as DeviceRoutes<TOptions>;

			return {
				[ORG_RULES_PATH[0]]: {
					...sessionOperations(ops),
					...signInRoutes,
					...organizationRoutes,
					...oauthRoutes,
					...deviceRoutes,
				},
			};
		},
		context(env, upstream) {
			const u = upstream as { db: object };
			const e = env as Record<string, unknown>;

			const rateLimiter: AuthRateLimiter = {};
			const agentBinding = options.rateLimiter?.agent?.binding;
			const agentLimiter =
				agentBinding && !isDevMode(e)
					? (e[agentBinding] as RateLimitBinding | undefined)
					: undefined;
			const ipBinding = options.rateLimiter?.ip.binding;
			if (ipBinding && e[ipBinding]) {
				rateLimiter.ip = e[ipBinding] as RateLimitBinding;
			}
			const emailBinding = options.rateLimiter?.email.binding;
			if (emailBinding && e[emailBinding]) {
				rateLimiter.email = e[emailBinding] as RateLimitBinding;
			}

			const read = { db: u.db, tables: store.tables };
			let auth = instances.get(e);
			if (!auth) {
				auth = buildAuth(e, u.db, store, options);
				instances.set(e, auth);
			}
			return {
				auth: auth as unknown as AuthInstance<TOptions>,
				...(options.organization
					? { tenancy: createTenancy(read, roles, membership) }
					: {}),
				...(options.mcp
					? {
							oauth: createOAuth({
								auth: auth as unknown as Parameters<
									typeof createOAuth
								>[0]["auth"],
								store: read,
								organizations: grantOrganizations(options),
								appUrl: appUrlOf(e, options.appUrlVar),
								limiter: agentLimiter,
							}),
						}
					: {}),
				...(rateLimiter.ip || rateLimiter.email
					? { _rateLimiter: rateLimiter }
					: {}),
				_trustedOrigins: [
					...trustedOriginsOf(options, e),
					...appOrigin(appUrlOf(e, options.appUrlVar)),
				],
			} as {
				auth: AuthInstance<TOptions>;
				_rateLimiter?: AuthRateLimiter;
				_trustedOrigins?: readonly string[];
			} & TenancyContext<TOptions> &
				OAuthContext<TOptions>;
		},
		serve: {
			paths: [AUTH_PREFIX, ...(options.mcp ? OAUTH_DISCOVERY_PREFIXES : [])],
			async fetch(request, _env, upstream) {
				const url = new URL(request.url);
				const u = upstream as {
					auth: AuthInstance<TOptions>;
					_rateLimiter?: AuthRateLimiter;
					_devMode?: boolean;
				};
				if (!u._devMode) {
					const denied = await checkRateLimit(request, url, u._rateLimiter);
					if (denied) return denied;
				}
				return u.auth.handler(request);
			},
		},
	};
}
