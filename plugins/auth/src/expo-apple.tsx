import {
	AppleAuthenticationScope,
	isAvailableAsync,
	signInAsync,
} from "expo-apple-authentication";
import type { AuthClient } from "./expo.tsx";

export interface NativeAppleSignInOptions {
	nonce?: string;
	requestedScopes?: AppleAuthenticationScope[];
}

export async function signInWithAppleNative(
	client: AuthClient,
	options?: NativeAppleSignInOptions,
) {
	if (!(await isAvailableAsync())) {
		return client.signIn.social({ provider: "apple" });
	}
	const credential = await signInAsync({
		nonce: options?.nonce,
		requestedScopes: options?.requestedScopes ?? [
			AppleAuthenticationScope.FULL_NAME,
			AppleAuthenticationScope.EMAIL,
		],
	});
	const idToken = credential.identityToken;
	if (!idToken) {
		throw new Error("Apple sign-in returned no identity token.");
	}
	const user =
		credential.fullName || credential.email
			? {
					name: credential.fullName
						? {
								firstName: credential.fullName.givenName ?? undefined,
								lastName: credential.fullName.familyName ?? undefined,
							}
						: undefined,
					email: credential.email ?? undefined,
				}
			: undefined;
	return client.signIn.social({
		provider: "apple",
		idToken: { token: idToken, nonce: options?.nonce, user },
	});
}
