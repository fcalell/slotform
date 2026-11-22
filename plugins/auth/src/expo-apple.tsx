import {
	AppleAuthenticationScope,
	isAvailableAsync,
	signInAsync,
} from "expo-apple-authentication";
import type { AuthClient } from "./expo.tsx";

export interface NativeAppleSignInOptions {
	// Raw nonce bound into the Apple ID token; Better Auth accepts the raw value
	// or its SHA-256 when present. Omit to skip nonce binding.
	nonce?: string;
	requestedScopes?: AppleAuthenticationScope[];
}

export async function signInWithAppleNative(
	client: AuthClient,
	options?: NativeAppleSignInOptions,
) {
	// Sign in with Apple is iOS-only; on Android fall back to the browser flow so
	// the provider still works cross-platform.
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
	// Apple returns name/email only on the FIRST authorization — forward them so
	// the server can persist them; later sign-ins rely on the ID token `sub`.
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
