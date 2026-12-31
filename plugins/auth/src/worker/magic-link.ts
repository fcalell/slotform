import { z } from "@slotform/api/schema";
import type { BetterAuthPlugin } from "better-auth";
import { magicLink } from "better-auth/plugins/magic-link";
import { delivery } from "./deliveries.ts";
import { isDevMode } from "./listener.ts";
import {
	type AuthOperations,
	assertRedirects,
	CLIENT,
	callAuth,
	EMAIL,
	limitEmail,
	METADATA,
	OAUTH_QUERY,
	redirectOf,
	withOAuthQuery,
} from "./operations.ts";
import { OAUTH_REDIRECT } from "./outputs.ts";
import type { AuthCallbacks } from "./runtime.ts";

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

function plugin(
	env: Record<string, unknown>,
	callbacks?: AuthCallbacks,
): BetterAuthPlugin {
	const sendMagicLink = delivery("sendMagicLink", callbacks, isDevMode(env));
	return magicLink({
		sendMagicLink: async ({ email, url, token }) => {
			await sendMagicLink({ email, url, token, env });
		},
		expiresIn: 300,
		disableSignUp: false,
		storeToken: "hashed",
	});
}
export const authMagicLink = { plugin, operations: magicLinkOperations };
export const authMagicLinkOAuth = {
	plugin,
	operations: magicLinkOauthOperations,
};
