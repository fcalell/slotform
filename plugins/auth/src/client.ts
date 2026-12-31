import type { BetterAuthClientPlugin } from "better-auth";
import { organizationClient } from "better-auth/client/plugins";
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
import type { OrganizationAccess } from "./types.ts";

export { emailOTPClient, magicLinkClient } from "better-auth/client/plugins";

type OrganizationClientAccess<A extends OrganizationAccess> = {
	ac: A["statements"] extends Record<string, readonly string[]>
		? AccessControl<A["statements"]>
		: undefined;
	roles: A["roles"] extends Record<string, unknown>
		? { [K in keyof A["roles"]]: Role }
		: undefined;
};

type OrganizationPlugin<A extends true | OrganizationAccess> =
	A extends OrganizationAccess
		? ReturnType<typeof organizationClient<OrganizationClientAccess<A>>>
		: ReturnType<typeof organizationClient<Record<never, never>>>;

export function organizationPlugin<const A extends true | OrganizationAccess>(
	access: A,
): OrganizationPlugin<A> {
	if (access === true) return organizationClient() as OrganizationPlugin<A>;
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
	}) as OrganizationPlugin<A>;
}

export function configureAuthClient<const P extends BetterAuthClientPlugin[]>(
	plugins: () => P,
): (options?: {
	baseURL?: string;
}) => ReactAuthClient<{ baseURL: string | undefined; plugins: P }> {
	return (options) =>
		createBetterAuthClient({ baseURL: options?.baseURL, plugins: plugins() });
}
