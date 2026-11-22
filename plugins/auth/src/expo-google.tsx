import {
	GoogleSignin,
	isSuccessResponse,
} from "@react-native-google-signin/google-signin";
import type { AuthClient } from "./expo.tsx";

export interface NativeGoogleSignInConfig {
	// Google "Web application" OAuth client id: docs/architecture/plugins/auth.md, "Native client".
	webClientId: string;
	// Google "iOS" OAuth client id (recommended on iOS).
	iosClientId?: string;
	scopes?: string[];
	offlineAccess?: boolean;
}

export async function signInWithGoogleNative(
	client: AuthClient,
	config: NativeGoogleSignInConfig,
) {
	GoogleSignin.configure({
		webClientId: config.webClientId,
		iosClientId: config.iosClientId,
		scopes: config.scopes,
		offlineAccess: config.offlineAccess,
	});
	// No-op on iOS; on Android it surfaces the Play Services update prompt before
	// the account sheet.
	await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
	const response = await GoogleSignin.signIn();
	if (!isSuccessResponse(response)) {
		throw new Error("Google sign-in was cancelled.");
	}
	const { idToken } = response.data;
	if (!idToken) {
		throw new Error("Google sign-in returned no id token.");
	}
	return client.signIn.social({
		provider: "google",
		idToken: { token: idToken },
	});
}
