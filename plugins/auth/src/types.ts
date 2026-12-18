import { z } from "zod";

export const AUTH_PREFIX = "/api/auth";

export const OAUTH_DISCOVERY_PREFIXES = [
	"/.well-known/oauth-authorization-server",
	"/.well-known/oauth-protected-resource",
] as const;

export const CLIENT_IP_HEADER = "cf-connecting-ip";

interface RateLimiterConfig {
	binding: string;
	limit: number;
	period: number;
}

const RATE_LIMITER_DEFAULTS: Record<
	"ip" | "email" | "agent",
	RateLimiterConfig
> = {
	ip: { binding: "RATE_LIMITER_IP", limit: 100, period: 60 },
	email: { binding: "RATE_LIMITER_EMAIL", limit: 3, period: 60 },
	agent: { binding: "RATE_LIMITER_AGENT", limit: 120, period: 60 },
};

function rateLimiterSchema(defaults: RateLimiterConfig) {
	return z
		.object({
			binding: z.string().default(defaults.binding),
			limit: z
				.number()
				.positive({
					error: "auth: rateLimiter.limit must be a positive number",
				})
				.default(defaults.limit),
			period: z
				.number()
				.positive({
					error: "auth: rateLimiter.period must be a positive number",
				})
				.default(defaults.period),
		})
		.default(defaults);
}

const organizationObjectSchema = z.object({
	ac: z.unknown().optional(),
	roles: z.record(z.string(), z.unknown()).optional(),
});

const socialProviderConfigSchema = z.object({
	clientIdVar: z.string().optional(),
	clientSecretVar: z.string().optional(),
});

const appleProviderConfigSchema = socialProviderConfigSchema.extend({
	appBundleIdentifier: z.string().optional(),
});

const passkeyObjectSchema = z.object({
	rpID: z.string().optional(),
	rpName: z.string().optional(),
	origin: z.union([z.string(), z.array(z.string())]).optional(),
	authenticatorSelection: z
		.object({
			authenticatorAttachment: z
				.enum(["platform", "cross-platform"])
				.optional(),
			requireResidentKey: z.boolean().optional(),
			residentKey: z.enum(["discouraged", "preferred", "required"]).optional(),
			userVerification: z
				.enum(["discouraged", "preferred", "required"])
				.optional(),
		})
		.optional(),
});

export const authOptionsSchema = z
	.object({
		cookies: z
			.object({
				prefix: z
					.string()
					.regex(/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/, {
						message:
							"a cookie name: letters, digits and !#$%&'*+-.^_`|~, without spaces",
					})
					.optional(),
				domain: z.string().optional(),
			})
			.optional(),
		session: z
			.object({
				expiresIn: z
					.number()
					.positive({
						error: "auth: session.expiresIn must be a positive number",
					})
					.optional(),
				updateAge: z.number().optional(),
				freshAge: z
					.number()
					.nonnegative({
						error: "auth: session.freshAge must be zero or a positive number",
					})
					.optional(),
			})
			.optional(),
		user: z
			.object({
				deleteUser: z.boolean().optional(),
			})
			.optional(),
		organization: z.union([z.boolean(), organizationObjectSchema]).optional(),
		emailOtp: z.boolean().default(true),
		magicLink: z.boolean().default(false),
		socialProviders: z
			.object({
				google: z.union([z.boolean(), socialProviderConfigSchema]).optional(),
				apple: z.union([z.boolean(), appleProviderConfigSchema]).optional(),
			})
			.optional(),
		expo: z
			.union([z.boolean(), z.object({ scheme: z.string().min(1) })])
			.optional(),
		passkey: z.union([z.literal(false), passkeyObjectSchema]).default(false),
		mcp: z.boolean().default(false),
		devices: z.boolean().default(false),
		signUp: z.enum(["open", "closed"]).default("open"),
		ownerVar: z.string().default("AUTH_OWNER_EMAIL"),
		secretVar: z.string().default("AUTH_SECRET"),
		appUrlVar: z.string().default("APP_URL"),
		rateLimiter: z
			.object({
				ip: rateLimiterSchema(RATE_LIMITER_DEFAULTS.ip),
				email: rateLimiterSchema(RATE_LIMITER_DEFAULTS.email),
				agent: rateLimiterSchema(RATE_LIMITER_DEFAULTS.agent),
			})
			.default(RATE_LIMITER_DEFAULTS),
	})
	.refine((options) => !options.mcp || options.organization, {
		error:
			"auth: `mcp` needs `organization`: an agent's grant is to one organization.",
		path: ["mcp"],
	});

export type AuthOptions = z.input<typeof authOptionsSchema>;

export type ResolvedAuthOptions = z.output<typeof authOptionsSchema>;

export type SocialProviderName = "google" | "apple";

export interface ResolvedSocialProvider {
	clientIdVar: string;
	clientSecretVar: string;
	appBundleIdentifier?: string;
}

const CONVENTIONAL_PROVIDER_VARS: Record<
	SocialProviderName,
	{ clientIdVar: string; clientSecretVar: string }
> = {
	google: {
		clientIdVar: "GOOGLE_CLIENT_ID",
		clientSecretVar: "GOOGLE_CLIENT_SECRET",
	},
	apple: {
		clientIdVar: "APPLE_CLIENT_ID",
		clientSecretVar: "APPLE_CLIENT_SECRET",
	},
};

type ProviderConfigOverrides = {
	clientIdVar?: string;
	clientSecretVar?: string;
	appBundleIdentifier?: string;
};

function resolveProvider(
	cfg: boolean | ProviderConfigOverrides | undefined,
	conventional: { clientIdVar: string; clientSecretVar: string },
): ResolvedSocialProvider | undefined {
	if (!cfg) return undefined;
	const overrides = cfg === true ? undefined : cfg;
	const resolved: ResolvedSocialProvider = {
		clientIdVar: overrides?.clientIdVar ?? conventional.clientIdVar,
		clientSecretVar: overrides?.clientSecretVar ?? conventional.clientSecretVar,
	};
	if (overrides?.appBundleIdentifier) {
		resolved.appBundleIdentifier = overrides.appBundleIdentifier;
	}
	return resolved;
}

export function resolveSocialProviders(
	input: ResolvedAuthOptions["socialProviders"],
): Partial<Record<SocialProviderName, ResolvedSocialProvider>> {
	const out: Partial<Record<SocialProviderName, ResolvedSocialProvider>> = {};
	if (!input) return out;
	const google = resolveProvider(
		input.google,
		CONVENTIONAL_PROVIDER_VARS.google,
	);
	if (google) out.google = google;
	const apple = resolveProvider(input.apple, CONVENTIONAL_PROVIDER_VARS.apple);
	if (apple) out.apple = apple;
	return out;
}

export interface AuthUser {
	id: string;
	email: string;
	emailVerified: boolean;
	name: string;
	image?: string | null;
	createdAt: Date;
	updatedAt: Date;
}

export type OtpType =
	| "sign-in"
	| "email-verification"
	| "forget-password"
	| "change-email";

export interface AuthCallbackPayloads<TEnv = unknown> {
	sendOTP: { email: string; code: string; type: OtpType; env: TEnv };
	sendMagicLink: { email: string; url: string; token: string; env: TEnv };
	sendInvitation: {
		invitationId: string;
		email: string;
		role: string;
		organization: { id: string; name: string; slug: string };
		inviter: { id: string; name: string; email: string };
		env: TEnv;
	};
	beforeDelete: { user: AuthUser; request?: Request; env: TEnv };
	sendDeleteVerification: {
		user: AuthUser;
		url: string;
		token: string;
		env: TEnv;
	};
	generateOTP: { email: string; type: OtpType; env: TEnv };
}
