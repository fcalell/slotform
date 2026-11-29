import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { passkeyClient } from "@better-auth/passkey/client";
import {
	emailOTPClient,
	magicLinkClient,
	organizationClient,
} from "better-auth/client/plugins";
import {
	type AccessControl,
	createAccessControl,
	type Role,
	role,
} from "better-auth/plugins/access";
import {
	createAuthClient as createBetterAuthClient,
	type ReactAuthClient,
} from "better-auth/react";

export interface OrganizationAccess {
	statements?: Record<string, readonly string[]>;
	roles?: Record<string, Record<string, readonly string[]>>;
}

export interface AuthClientOptions {
	baseURL?: string;
	passkey?: boolean;
	emailOtp?: boolean;
	magicLink?: boolean;
	organization?: boolean | OrganizationAccess;
	mcp?: boolean;
}

type OrganizationClientAccess<A extends OrganizationAccess> = {
	ac: A["statements"] extends Record<string, readonly string[]>
		? AccessControl<A["statements"]>
		: undefined;
	roles: A["roles"] extends Record<string, unknown>
		? { [K in keyof A["roles"]]: Role }
		: undefined;
};

type ClientPlugins<O extends AuthClientOptions> = [
	...(O["passkey"] extends true ? [ReturnType<typeof passkeyClient>] : []),
	...(O["emailOtp"] extends false ? [] : [ReturnType<typeof emailOTPClient>]),
	...(O["magicLink"] extends true ? [ReturnType<typeof magicLinkClient>] : []),
	...(O["organization"] extends true
		? [ReturnType<typeof organizationClient<Record<never, never>>>]
		: O["organization"] extends infer A extends OrganizationAccess
			? [ReturnType<typeof organizationClient<OrganizationClientAccess<A>>>]
			: []),
	...(O["mcp"] extends true ? [ReturnType<typeof oauthProviderClient>] : []),
];

type BetterAuthClient<O extends AuthClientOptions> = ReactAuthClient<{
	baseURL: string | undefined;
	plugins: ClientPlugins<O>;
}>;

function organizationPlugin(access: true | OrganizationAccess) {
	if (access === true) return organizationClient();
	return organizationClient({
		...(access.statements
			? { ac: createAccessControl(access.statements) }
			: {}),
		...(access.roles
			? {
					roles: Object.fromEntries(
						Object.entries(access.roles).map(([name, grants]) => [
							name,
							role(grants),
						]),
					),
				}
			: {}),
	});
}

export function createAuthClient<const O extends AuthClientOptions>(
	options: O,
): BetterAuthClient<O> {
	const plugins = [
		...(options.passkey ? [passkeyClient()] : []),
		...(options.emailOtp === false ? [] : [emailOTPClient()]),
		...(options.magicLink ? [magicLinkClient()] : []),
		...(options.organization ? [organizationPlugin(options.organization)] : []),
		...(options.mcp ? [oauthProviderClient()] : []),
	] as ClientPlugins<O>;
	return createBetterAuthClient({ baseURL: options.baseURL, plugins });
}

export type AuthClient<O extends AuthClientOptions = AuthClientOptions> =
	ReturnType<typeof createAuthClient<O>>;
