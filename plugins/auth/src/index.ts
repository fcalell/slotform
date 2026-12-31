import { readFileSync } from "node:fs";
import type { PluginRuntimeEntry } from "@slotform/api";
import { api } from "@slotform/api";
import { RESERVED_SLUGS, slugify } from "@slotform/api/lib/slugify";
import type { ContributionCtx } from "@slotform/cli";
import { callback, GENERATED_DIR, plugin, slot, slotsOf } from "@slotform/cli";
import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { literalToProps, renderTsSourceFile } from "@slotform/cli/ast";
import { cliSlots } from "@slotform/cli/cli-slots";
import type { cloudflare } from "@slotform/cloudflare";
import { db } from "@slotform/db";
import type { expo } from "@slotform/expo";
import type { react } from "@slotform/react";
import type { screens } from "@slotform/screens";
import { z } from "zod";
import { defaultOrgStatements } from "./access.ts";
import {
	SCHEMA,
	schemaModulesOf,
	setsOf,
	tableNamesOf,
} from "./schema/sets.ts";
import {
	type AuthCallbackPayloads,
	authOptionsSchema,
	type OrganizationAccess,
	type ResolvedAuthOptions,
	resolveSocialProviders,
} from "./types.ts";
import { AUTH_PREFIX, OAUTH_DISCOVERY_PREFIXES } from "./wire.ts";

const cloudflareSlots = slotsOf<typeof cloudflare>("cloudflare");
const reactSlots = slotsOf<typeof react>("react");
const screensSlots = slotsOf<typeof screens>("screens");
const expoSlots = slotsOf<typeof expo>("expo");

const manifest = z
	.object({
		dependencies: z.object({
			"better-auth": z.string(),
			"@better-auth/core": z.string(),
		}),
		peerDependencies: z.object({
			"@better-auth/api-key": z.string(),
			"@better-auth/passkey": z.string(),
			"@better-auth/expo": z.string(),
			"@better-auth/cimd": z.string(),
			"@better-auth/mcp": z.string(),
			"@better-auth/oauth-provider": z.string(),
		}),
	})
	.parse(
		JSON.parse(
			readFileSync(new URL("../package.json", import.meta.url), "utf8"),
		),
	);

function phoneModules(): string[] {
	return z
		.array(z.string())
		.parse(
			JSON.parse(
				readFileSync(new URL("./phone-modules.json", import.meta.url), "utf8"),
			),
		);
}

function capabilityDependencies(options: ResolvedAuthOptions) {
	const selected: (keyof typeof manifest.peerDependencies)[] = [];
	if (options.devices) selected.push("@better-auth/api-key");
	if (options.passkey) selected.push("@better-auth/passkey");
	if (options.expo) selected.push("@better-auth/expo");
	if (options.mcp)
		selected.push(
			"@better-auth/mcp",
			"@better-auth/oauth-provider",
			"@better-auth/cimd",
		);
	if (!selected.length) return undefined;
	return {
		...manifest.dependencies,
		...Object.fromEntries(
			selected.map((name) => [name, manifest.peerDependencies[name]]),
		),
	};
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

const objectExpression = (value: Record<string, unknown>): TsExpression => ({
	kind: "object",
	properties: Object.entries(literalToProps(value)).map(([key, value]) => ({
		key,
		value,
	})),
});

const runtimeParts = slot.derived({
	source: SOURCE,
	name: "runtimeParts",
	inputs: {
		dialect: db.slots.dialect,
		cors: api.slots.cors,
		devCors: api.slots.devCorsOrigins,
		devTargets: api.slots.devTargetOrigins,
		reserved: reservedSlugs,
		nativeScheme: api.slots.nativeScheme,
	},
	compute: async (
		inp,
		ctx: ContributionCtx<ResolvedAuthOptions>,
	): Promise<{
		options: Record<string, TsExpression>;
		imports: TsImportSpec[];
	}> => {
		if (inp.cors.length === 0) {
			throw new Error(
				"auth: cannot generate runtime — no trusted origins are available. " +
					"Better Auth requires at least one trusted origin for CSRF protection. " +
					"Fix by one of:\n" +
					"  • set `app.domain` in slotform.config.ts (derives https://<domain> + https://app.<domain>)\n" +
					"  • set `app.origins: [...]` to supply the allow-list explicitly",
			);
		}

		const {
			rateLimiter,
			ownerVar,
			organization,
			expo,
			passkey,
			emailOtp,
			magicLink,
			mcp,
			devices,
			socialProviders,
			...base
		} = ctx.options;
		const devOrigins = [...inp.devCors, ...inp.devTargets];
		const trustedOrigins = [...inp.cors];
		if (expo) {
			const scheme = typeof expo === "object" ? expo.scheme : inp.nativeScheme;
			if (scheme === null)
				throw new Error(
					"auth: `expo: true` trusts the native app's deep-link scheme, and no plugin contributes one. Add `expo()` to slotform.config.ts, or name the phone's scheme: `expo: { scheme }`.",
				);
			trustedOrigins.push(`${scheme}://`, `${scheme}://*`);
		}
		const options = literalToProps({
			...base,
			...(base.signUp === "closed" ? { ownerVar } : {}),
			rateLimiter: {
				ip: { binding: rateLimiter.ip.binding },
				email: { binding: rateLimiter.email.binding },
				...(mcp ? { agent: { binding: rateLimiter.agent.binding } } : {}),
			},
			trustedOrigins,
			...(devOrigins.length ? { devTrustedOrigins: devOrigins } : {}),
			...(expo ? { sameSite: "none" } : {}),
			...(organization
				? {
						organization: organizationAccess(organization),
						reservedSlugs: [
							...new Set([...RESERVED_SLUGS, ...inp.reserved]),
						].sort(),
					}
				: {}),
		});
		const imports: TsImportSpec[] = [];
		function include(
			key: keyof ResolvedAuthOptions,
			path: string,
			name: string,
			...args: TsExpression[]
		) {
			imports.push({ source: `@slotform/auth/runtime/${path}`, named: [name] });
			const callee: TsExpression = { kind: "identifier", name };
			options[key] = args.length ? { kind: "call", callee, args } : callee;
		}
		if (emailOtp)
			include(
				"emailOtp",
				"email-otp",
				mcp ? "authEmailOtpOAuth" : "authEmailOtp",
			);
		if (magicLink)
			include(
				"magicLink",
				"magic-link",
				mcp ? "authMagicLinkOAuth" : "authMagicLink",
			);
		if (expo) include("expo", "expo", "authExpo");
		const providers = resolveSocialProviders(socialProviders);
		if (Object.keys(providers).length)
			include(
				"socialProviders",
				"social",
				"authSocial",
				objectExpression(providers),
			);
		for (const set of setsOf({ devices, passkey, mcp })) {
			if (!set.option) continue;
			const name = `auth${set.option[0]?.toUpperCase()}${set.option.slice(1)}Tables`;
			imports.push({
				source: SCHEMA[inp.dialect] + set.module,
				namespace: name,
			});
			const tables: TsExpression = {
				kind: "object",
				properties: Object.keys(set.tables).map((key) => ({
					key,
					value: {
						kind: "member",
						object: { kind: "identifier", name },
						property: key,
					},
				})),
			};
			if (set.option === "devices")
				include("devices", "devices", "authDevices", tables);
			if (set.option === "mcp") include("mcp", "oauth", "authOAuth", tables);
			if (set.option === "passkey" && passkey)
				include(
					"passkey",
					"passkey",
					"authPasskey",
					tables,
					objectExpression({
						rpID: passkey.rpID ?? ctx.app.domain,
						rpName: passkey.rpName ?? ctx.app.name,
						origin: passkey.origin ?? inp.cors,
						...(devOrigins.length ? { devOrigin: devOrigins } : {}),
						...(passkey.authenticatorSelection
							? { authenticatorSelection: passkey.authenticatorSelection }
							: {}),
					}),
				);
		}
		if (await wiresScopes(ctx, ctx.options)) {
			imports.push({
				source: `../${SCOPES_FILE}`,
				namespace: SCOPES_IDENTIFIER,
			});
			options.scopes = { kind: "identifier", name: SCOPES_IDENTIFIER };
		}
		return { options, imports };
	},
});

const runtimeOptions = slot.derived({
	source: SOURCE,
	name: "runtimeOptions",
	inputs: { runtime: runtimeParts },
	compute: ({ runtime }) => runtime.options,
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

export interface AuthClientFlags {
	passkey: boolean;
	emailOtp: boolean;
	magicLink: boolean;
	organization: boolean | OrganizationAccess;
	mcp: boolean;
}

function browserClient(flags: AuthClientFlags): string {
	const named = ["configureAuthClient"];
	const imports: TsImportSpec[] = [{ source: "@slotform/auth/client", named }];
	const items: TsExpression[] = [];
	function include(name: string, source?: string, args: TsExpression[] = []) {
		if (source) imports.push({ source, named: [name] });
		else named.push(name);
		items.push({ kind: "call", callee: { kind: "identifier", name }, args });
	}
	if (flags.passkey) include("passkeyClient", "@better-auth/passkey/client");
	if (flags.emailOtp) include("emailOTPClient");
	if (flags.magicLink) include("magicLinkClient");
	if (flags.organization)
		include("organizationPlugin", undefined, [
			flags.organization === true
				? { kind: "boolean", value: true }
				: objectExpression({ ...flags.organization }),
		]);
	if (flags.mcp)
		include("oauthProviderClient", "@better-auth/oauth-provider/client");
	return renderTsSourceFile({
		imports,
		statements: [
			{
				kind: "const",
				name: "createAuthClient",
				exported: true,
				value: {
					kind: "call",
					callee: { kind: "identifier", name: "configureAuthClient" },
					args: [{ kind: "arrow", params: [], body: { kind: "array", items } }],
				},
			},
			{
				kind: "export-type",
				name: "AuthClient",
				type: {
					kind: "reference",
					name: "ReturnType<typeof createAuthClient>",
				},
			},
		],
	});
}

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
			page: "auth",
			trigger:
				"Changing sign-in, accounts, organizations, scopes, roles, device keys or MCP connections, or writing `src/worker/plugins/auth.ts`",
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

		api.slots.mcpAuth.contribute(() =>
			self.options.mcp || self.options.devices ? true : undefined,
		),
		self.slots.reservedSlugs.contribute(async (ctx) =>
			(await ctx.resolve(api.slots.mcpMount))?.path?.slice(1),
		),

		api.slots.workerImports.contribute(
			async (ctx) => (await ctx.resolve(runtimeParts)).imports,
		),
		cliSlots.initDeps.contribute(() => capabilityDependencies(self.options)),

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

		cliSlots.artifactFiles.contribute(async (ctx) => {
			if (!ctx.has("react")) return undefined;
			const flags = await ctx.resolve(self.slots.clientFlags);
			return flags
				? { path: `${GENERATED_DIR}/auth.ts`, content: browserClient(flags) }
				: undefined;
		}),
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
