import { z } from "@slotform/api/schema";
import type { BetterAuthPlugin } from "better-auth";
import { emailOTP } from "better-auth/plugins/email-otp";
import type { OtpType } from "../types.ts";
import { delivery } from "./deliveries.ts";
import { isDevMode } from "./listener.ts";
import {
	type AuthOperations,
	CLIENT,
	callAuth,
	EMAIL,
	type FullApi,
	limitEmail,
	OAUTH_QUERY,
	withOAuthQuery,
} from "./operations.ts";
import { OAUTH_REDIRECT, type OAuthRedirect, SIGNED_IN } from "./outputs.ts";
import type { AuthCallbacks } from "./runtime.ts";

const OTP_LENGTH = 6;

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

function plugin(
	env: Record<string, unknown>,
	callbacks?: AuthCallbacks,
): BetterAuthPlugin {
	const sendOTP = delivery("sendOTP", callbacks, isDevMode(env));
	const serveCode =
		isDevMode(env) && typeof env.SLOTFORM_SERVE_CODE === "string"
			? env.SLOTFORM_SERVE_CODE
			: undefined;
	return emailOTP({
		sendVerificationOTP: async ({ email, otp, type }) => {
			await sendOTP({ email, code: otp, type, env });
		},
		...(callbacks?.generateOTP || serveCode
			? {
					generateOTP: ({ email, type }: { email: string; type: OtpType }) =>
						email === env.SLOTFORM_SERVE_EMAIL
							? serveCode
							: callbacks?.generateOTP?.({ email, type, env }),
				}
			: {}),
		otpLength: OTP_LENGTH,
		expiresIn: 300,
		allowedAttempts: 3,
	});
}
export const authEmailOtp = { plugin, operations: emailOtpOperations };
export const authEmailOtpOAuth = {
	plugin,
	operations: emailOtpOauthOperations,
};
