import type { BetterAuthOptions } from "better-auth/minimal";
import type { ResolvedSocialProvider, SocialProviderName } from "../types.ts";

export function authSocial(
	providers: Partial<Record<SocialProviderName, ResolvedSocialProvider>>,
) {
	return (env: Record<string, unknown>) => {
		const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> =
			{};
		const google = providers.google;
		if (google) {
			socialProviders.google = {
				clientId: env[google.clientIdVar] as string,
				clientSecret: env[google.clientSecretVar] as string,
			};
		}
		const apple = providers.apple;
		if (apple) {
			socialProviders.apple = {
				clientId: env[apple.clientIdVar] as string,
				clientSecret: env[apple.clientSecretVar] as string,
				appBundleIdentifier: apple.appBundleIdentifier,
			};
		}

		return socialProviders;
	};
}
