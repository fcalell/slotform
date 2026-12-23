import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PluginRuntimeEntry } from "@slotform/api";
import { api } from "@slotform/api";
import { RESERVED_SLUGS, slugify } from "@slotform/api/lib/slugify";
import type { ContributionCtx } from "@slotform/cli";
import { callback, GENERATED_DIR, plugin, slot, slotsOf } from "@slotform/cli";
import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { literalToProps } from "@slotform/cli/ast";
import { cliSlots } from "@slotform/cli/cli-slots";
import type { cloudflare } from "@slotform/cloudflare";
import { db } from "@slotform/db";
import type { expo } from "@slotform/expo";
import type { react } from "@slotform/react";
import type { screens } from "@slotform/screens";
import { defaultOrgStatements } from "./access.ts";
import type { AuthClientOptions, OrganizationAccess } from "./client.ts";
import { schemaModulesOf, tableNamesOf } from "./schema/sets.ts";
import {
	AUTH_PREFIX,
	type AuthCallbackPayloads,
	authOptionsSchema,
	OAUTH_DISCOVERY_PREFIXES,
	type ResolvedAuthOptions,
	resolveSocialProviders,
} from "./types.ts";

const cloudflareSlots = slotsOf<typeof cloudflare>("cloudflare");
const reactSlots = slotsOf<typeof react>("react");
const screensSlots = slotsOf<typeof screens>("screens");
const expoSlots = slotsOf<typeof expo>("expo");

function phoneModules(): string[] {
	for (
		let dir = dirname(
			fileURLToPath(import.meta.resolve("@better-auth/expo/client")),
		);
		dirname(dir) !== dir;
		dir = dirname(dir)
	) {
		const manifest = join(dir, "package.json");
		if (!existsSync(manifest)) continue;
		const pkg = JSON.parse(readFileSync(manifest, "utf8")) as {
			name?: string;
			peerDependencies?: Record<string, string>;
		};
		if (pkg.name !== "@better-auth/expo") continue;
		return Object.keys(pkg.peerDependencies ?? {}).filter((name) =>
			name.startsWith("expo-"),
		);
	}
	throw new Error(
		"auth: @better-auth/expo is not installed beside @slotform/auth.",
	);
}

const SOURCE = "auth";

const CALLBACK_FILE = "src/worker/plugins/auth.ts";

const SERVE_EMAIL = "fixture@example.com";

const SCOPES_FILE = "src/shared/scopes.ts";
const SCOPES_IDENTIFIER = "scopes";

function statementsOf(
	org: ResolvedAuthOptions["organization"],
): Record<string, readonly string[]> | undefined {
	if (typeof org !== "object") return undefined;
	return (
		org.ac as { statements?: Record<string, readonly string[]> } | undefined
	)?.statements;
}

function organizationAccess(
	org: ResolvedAuthOptions["organization"],
): OrganizationAccess | boolean {
	if (typeof org !== "object") return Boolean(org);
	const statements = statementsOf(org);
	return {
		...(statements ? { statements } : {}),
		...(org.roles
			? {
					roles: org.roles as Record<string, Record<string, readonly string[]>>,
				}
			: {}),
	};
}

async function wiresScopes(
	ctx: { fileExists(path: string): Promise<boolean> },
	options: ResolvedAuthOptions,
): Promise<boolean> {
	return Boolean(options.organization) && (await ctx.fileExists(SCOPES_FILE));
}

const reservedSlugs = slot.list<string>({
	source: SOURCE,
	name: "reservedSlugs",
});

const runtimeOptions = slot.derived({
	source: SOURCE,
	name: "runtimeOptions",
	inputs: {
		cors: api.slots.cors,
		devCors: api.slots.devCorsOrigins,
		devTargets: api.slots.devTargetOrigins,
		reserved: reservedSlugs,
		nativeScheme: api.slots.nativeScheme,
	},
	compute: async (
		inp,
		ctx: ContributionCtx<ResolvedAuthOptions>,
	): Promise<Record<string, TsExpression>> => {
		if (inp.cors.length === 0) {
			throw new Error(
				"auth: cannot generate runtime — no trusted origins are available. " +
					"Better Auth requires at least one trusted origin for CSRF protection. " +
					"Fix by one of:\n" +
					"  • set `app.domain` in slotform.config.ts (derives https://<domain> + https://app.<domain>)\n" +
					"  • set `app.origins: [...]` to supply the allow-list explicitly",
			);
		}

		const rawOptions = { ...(ctx.options as Record<string, unknown>) };
		delete rawOptions.callbacks;
		rawOptions.rateLimiter = {
			ip: { binding: ctx.options.rateLimiter.ip.binding },
			email: { binding: ctx.options.rateLimiter.email.binding },
			...(ctx.options.mcp
				? { agent: { binding: ctx.options.rateLimiter.agent.binding } }
				: {}),
		};
		if (!ctx.options.mcp) delete rawOptions.mcp;
		const resolvedProviders = resolveSocialProviders(
			ctx.options.socialProviders,
		);
		if (Object.keys(resolvedProviders).length > 0) {
			rawOptions.socialProviders = resolvedProviders;
		} else {
			delete rawOptions.socialProviders;
		}
		if (!ctx.options.devices) delete rawOptions.devices;
		if (ctx.options.signUp !== "closed") delete rawOptions.ownerVar;
		const expoEnabled = Boolean(ctx.options.expo);
		if (expoEnabled) rawOptions.expo = true;
		else delete rawOptions.expo;
		const scheme =
			typeof ctx.options.expo === "object"
				? ctx.options.expo.scheme
				: inp.nativeScheme;

		const devOrigins = [...inp.devCors, ...inp.devTargets];
		const passkey = ctx.options.passkey;
		if (passkey) {
			rawOptions.passkey = {
				rpID: passkey.rpID ?? ctx.app.domain,
				rpName: passkey.rpName ?? ctx.app.name,
				origin: passkey.origin ?? inp.cors,
				...(devOrigins.length > 0 ? { devOrigin: devOrigins } : {}),
				...(passkey.authenticatorSelection
					? { authenticatorSelection: passkey.authenticatorSelection }
					: {}),
			};
		} else {
			delete rawOptions.passkey;
		}

		if (typeof ctx.options.organization === "object") {
			rawOptions.organization = organizationAccess(ctx.options.organization);
		}
		if (ctx.options.organization) {
			rawOptions.reservedSlugs = [
				...new Set([...RESERVED_SLUGS, ...inp.reserved]),
			].sort();
		}

		const props = literalToProps(rawOptions);

		const trustedOrigins = [...inp.cors];
		if (expoEnabled) {
			if (scheme === null) {
				throw new Error(
					"auth: `expo: true` trusts the native app's deep-link scheme, and no plugin contributes one. Add `expo()` to slotform.config.ts, or name the phone's scheme: `expo: { scheme }`.",
				);
			}
			trustedOrigins.push(`${scheme}://`, `${scheme}://*`);
		}
		props.trustedOrigins = {
			kind: "array",
			items: trustedOrigins.map((o) => ({ kind: "string", value: o })),
		};

		if (devOrigins.length > 0) {
			props.devTrustedOrigins = {
				kind: "array",
				items: devOrigins.map((o) => ({ kind: "string", value: o })),
			};
		}

		if (expoEnabled) {
			props.sameSite = { kind: "string", value: "none" };
		}

		if (await wiresScopes(ctx, ctx.options)) {
			props.scopes = { kind: "identifier", name: SCOPES_IDENTIFIER };
		}

		return props;
	},
});

const appUrlDevDefault = slot.derived({
	source: SOURCE,
	name: "appUrlDevDefault",
	inputs: {
		devCors: api.slots.devCorsOrigins,
		devTargets: api.slots.devTargetOrigins,
	},
	compute: (inp, ctx): string =>
		inp.devCors[0] ?? inp.devTargets[0] ?? `https://${ctx.app.domain}`,
});

const callbackFile = slot.value<string>({
	source: SOURCE,
	name: "callbackFile",
	seed: () => CALLBACK_FILE,
});

const cookiePrefix = slot.value<string, ResolvedAuthOptions>({
	source: SOURCE,
	name: "cookiePrefix",
	seed: (ctx) => ctx.options.cookies?.prefix ?? "better-auth",
});

export type AuthClientFlags = Required<Omit<AuthClientOptions, "baseURL">>;

const clientFlags = slot.value<AuthClientFlags | null>({
	source: SOURCE,
	name: "clientFlags",
	seed: () => null,
});

const RUNTIME = {
	sqlite: "@slotform/auth/runtime",
	postgres: "@slotform/auth/runtime/postgres",
} as const;

export const auth = plugin("auth", {
	label: "Auth",

	schema: authOptionsSchema,

	requires: ["api", "db"],

	callbacks: {
		sendOTP: callback.optional<AuthCallbackPayloads["sendOTP"]>(),
		sendMagicLink: callback.optional<AuthCallbackPayloads["sendMagicLink"]>(),
		sendInvitation: callback.optional<AuthCallbackPayloads["sendInvitation"]>(),
		beforeDelete: callback.optional<AuthCallbackPayloads["beforeDelete"]>(),
		sendDeleteVerification:
			callback.optional<AuthCallbackPayloads["sendDeleteVerification"]>(),
		generateOTP: callback.optional<
			AuthCallbackPayloads["generateOTP"],
			string | undefined
		>(),
	},

	guide: [
		{
			page: "config",
			trigger:
				"Configuring auth: `auth()` options, its env vars, or the auth tables `src/schema/index.ts` re-exports",
		},
		{
			page: "callbacks",
			trigger:
				"Writing `src/worker/plugins/auth.ts`: sending codes, magic links or invitations, account deletion, or a sign-in flow of your own",
		},
		{
			page: "sign-in",
			trigger:
				"Adding OAuth, passkeys or magic links, or calling auth from the web or native client",
		},
		{
			page: "mcp-oauth",
			trigger:
				"Letting an MCP client connect (`mcp: true`), verifying its access token, or listing and revoking the clients a member connected",
		},
		{
			page: "devices",
			trigger:
				"Letting a machine with no browser (an agent daemon, a sync client) call the API, `/ws` or a service route as a member (`devices: true`)",
		},
		{
			page: "organizations",
			trigger:
				"Working with organizations, members, invitations, roles or organization slugs",
		},
		{
			page: "scopes",
			trigger:
				"Declaring a tenancy tier below the organization (`defineScope`)",
		},
		{
			page: "abilities",
			trigger:
				"Gating access by a record's own data (an owner column, a per-record role)",
		},
		{ page: "add-a-role", trigger: "Adding a role or a permission" },
		{
			page: "protect-by-scope",
			trigger:
				"Restricting a procedure to the members of an organization or a scope",
		},
	],

	slots: {
		runtimeOptions,
		appUrlDevDefault,
		callbackFile,
		cookiePrefix,
		clientFlags,
		reservedSlugs,
	},

	contributes: (self) => [
		cliSlots.initPrompts.contribute((ctx) => {
			const cookiePrefixDefault = slugify(ctx.app.name);
			return {
				plugin: "auth",
				ask: async ({ prompt }) => {
					const prefix = await prompt.text("Cookie prefix:", {
						default: cookiePrefixDefault,
					});
					const organization = await prompt.confirm("Include organizations?");
					return { cookies: { prefix }, organization };
				},
			};
		}),

		cliSlots.initPrompts.contribute(() =>
			self.options.expo
				? undefined
				: {
						plugin: "auth",
						joins: ["expo"],
						ask: async ({ prompt, plugins }) =>
							plugins.includes("expo") &&
							(await prompt.confirm("Sign in from the phone app?", {
								default: true,
							}))
								? { expo: true }
								: {},
					},
		),

		cloudflareSlots.compatibilityFlags.contribute(() => "nodejs_compat"),

		expoSlots.nativeModules.contribute(() =>
			self.options.expo ? phoneModules() : undefined,
		),

		cloudflareSlots.bindings.contribute(() => [
			{
				kind: "rate_limiter" as const,
				binding: self.options.rateLimiter.ip.binding,
				simple: {
					limit: self.options.rateLimiter.ip.limit,
					period: self.options.rateLimiter.ip.period,
				},
			},
			{
				kind: "rate_limiter" as const,
				binding: self.options.rateLimiter.email.binding,
				simple: {
					limit: self.options.rateLimiter.email.limit,
					period: self.options.rateLimiter.email.period,
				},
			},
			...(self.options.mcp
				? [
						{
							kind: "rate_limiter" as const,
							binding: self.options.rateLimiter.agent.binding,
							simple: {
								limit: self.options.rateLimiter.agent.limit,
								period: self.options.rateLimiter.agent.period,
							},
						},
					]
				: []),
		]),

		api.slots.env.contribute(async (ctx) => {
			const devAppUrl = await ctx.resolve(self.slots.appUrlDevDefault);
			const providerSecrets = Object.values(
				resolveSocialProviders(self.options.socialProviders),
			)
				.filter((p): p is NonNullable<typeof p> => p !== undefined)
				.flatMap((p) => [
					{ name: p.clientIdVar, devDefault: "dev-oauth-client-id" },
					{ name: p.clientSecretVar, devDefault: "dev-oauth-client-secret" },
				]);
			return [
				{
					name: self.options.secretVar,
					devDefault: "dev-secret-change-me-32-chars-minimum",
					validate: { minLength: 32 },
				},
				{
					name: self.options.appUrlVar,
					devDefault: devAppUrl,
					validate: { url: true, devLocalhost: true },
				},
				...providerSecrets,
				...(self.options.signUp === "closed"
					? [{ name: self.options.ownerVar, devDefault: SERVE_EMAIL }]
					: []),
			];
		}),

		api.slots.routePrefixes.contribute(() =>
			self.options.mcp
				? [AUTH_PREFIX, ...OAUTH_DISCOVERY_PREFIXES]
				: AUTH_PREFIX,
		),

		screensSlots.serveEnv.contribute(() => ({ url }) => ({
			[self.options.appUrlVar]: url,
			...(self.options.emailOtp === false
				? {}
				: {
						SLOTFORM_SERVE_EMAIL: SERVE_EMAIL,
						SLOTFORM_SERVE_CODE: "000000",
					}),
		})),

		screensSlots.serveControls.contribute(() =>
			self.options.emailOtp === false ? undefined : "@slotform/auth/serve",
		),

		screensSlots.handlerModules.contribute(() => "@slotform/auth/screens"),
		screensSlots.fixtureModules.contribute(
			() => "@slotform/auth/screens-fixtures",
		),

		api.slots.serverAuth.contribute(() => true),

		api.slots.mcpAuth.contribute(() => (self.options.mcp ? true : undefined)),
		self.slots.reservedSlugs.contribute(() =>
			self.options.mcp ? "mcp" : undefined,
		),

		api.slots.workerImports.contribute(
			async (ctx): Promise<TsImportSpec | undefined> =>
				(await wiresScopes(ctx, self.options))
					? { source: `../${SCOPES_FILE}`, namespace: SCOPES_IDENTIFIER }
					: undefined,
		),

		self.slots.reservedSlugs.contribute((ctx) =>
			ctx.has("react") ? ctx.resolve(reactSlots.topLevelRoutes) : undefined,
		),

		self.slots.clientFlags.contribute(() => ({
			passkey: self.options.passkey !== false,
			emailOtp: self.options.emailOtp,
			magicLink: self.options.magicLink,
			organization: organizationAccess(self.options.organization),
			mcp: self.options.mcp,
		})),

		api.slots.pluginRuntimes.contribute(
			async (ctx): Promise<PluginRuntimeEntry> => {
				const options = await ctx.resolve(self.slots.runtimeOptions);
				return {
					plugin: "auth",
					import: {
						source: RUNTIME[await ctx.resolve(db.slots.dialect)],
						default: "authRuntime",
					},
					identifier: "authRuntime",
					options,
				};
			},
		),

		api.slots.callbacks.contribute(async (ctx) => {
			const path = await ctx.resolve(self.slots.callbackFile);
			const exists = await ctx.fileExists(path);
			if (!exists) return undefined;
			if (!path.startsWith("src/")) {
				throw new Error(
					`auth: \`auth.slots.callbackFile\` must live under \`src/\` ` +
						`(got \`${path}\`). The generated worker imports callbacks relative ` +
						`to \`${GENERATED_DIR}/worker.ts\` and cannot reach paths outside \`src/\`.`,
				);
			}
			const importSource = `../${path}`;
			return {
				auth: {
					import: {
						source: importSource,
						default: "authCallbacks",
					},
					identifier: "authCallbacks",
				},
			};
		}),

		api.slots.rbacStatements.contribute(() => {
			const org = self.options.organization;
			if (!org) return undefined;
			return statementsOf(org) ?? defaultOrgStatements;
		}),

		api.slots.entities.contribute(() => tableNamesOf(self.options)),

		db.slots.schemaModules.contribute(async (ctx) =>
			schemaModulesOf(self.options, await ctx.resolve(db.slots.dialect)),
		),
	],
});

export type { AuthOptions } from "./types.ts";
