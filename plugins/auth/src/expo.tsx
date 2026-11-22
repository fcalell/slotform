import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient as createBetterAuthClient } from "better-auth/react";
import { createContext, type ReactNode, useContext } from "react";

// Secure-storage shape derived from `expoClient`'s option: docs/architecture/plugins/auth.md, "Native client".
type ExpoClientStorage = NonNullable<
	Parameters<typeof expoClient>[0]
>["storage"];

export interface AuthClientConfig {
	// Base URL of the Better Auth worker (e.g. https://api.example.com). A function
	// is read whenever the client is used, so an app whose server is chosen while it
	// runs changes the address with no restart: the client built for the old address
	// (and its session) is dropped and the next call builds one for the new. Sign the
	// viewer out of the old server first.
	baseURL: string | (() => string);
	// Deep-link scheme for the OAuth redirect back into the app. Matches the
	// Expo app `scheme` (and the `expo` plugin's `scheme` option).
	scheme: string;
	// Secure key-value store tokens persist in: docs/architecture/plugins/auth.md, "Native client".
	storage: ExpoClientStorage;
	// Prefix for stored keys. Defaults to the scheme.
	storagePrefix?: string;
	// Prefix of the session cookies the worker sets: docs/architecture/plugins/auth.md, "Cookie prefix".
	cookiePrefix?: string;
}

function build(config: AuthClientConfig, baseURL: string) {
	return createBetterAuthClient({
		baseURL,
		plugins: [
			expoClient({
				scheme: config.scheme,
				storagePrefix: config.storagePrefix ?? config.scheme,
				storage: config.storage,
				cookiePrefix: config.cookiePrefix,
			}),
			// Passwordless email sign-in alongside the social providers. The server
			// enables it via `emailOtp` (on by default); screens drive it through the
			// `sendEmailOtp` / `signInWithEmailOtp` helpers below.
			emailOTPClient(),
		],
	});
}

export type AuthClient = ReturnType<typeof build>;

export function createAuthClient(config: AuthClientConfig): AuthClient {
	const { baseURL } = config;
	if (typeof baseURL === "string") return build(config, baseURL);
	// Better Auth fixes the address when it builds a client, so the client the
	// caller holds is a stand-in for the one built for the address now: a property
	// read asks for the address and, when it moved, builds the client again.
	let at: string | undefined;
	let current: AuthClient | undefined;
	const now = (): AuthClient => {
		const url = baseURL();
		if (current === undefined || url !== at) {
			at = url;
			current = build(config, url);
		}
		return current;
	};
	return new Proxy({} as AuthClient, {
		get: (_, key) => Reflect.get(now(), key),
		has: (_, key) => Reflect.has(now(), key),
	});
}

const AuthClientContext = createContext<AuthClient | null>(null);

export interface AuthProviderProps {
	client: AuthClient;
	children: ReactNode;
}

// Auth client provider: docs/architecture/plugins/auth.md, "Native client".
export function AuthProvider(props: AuthProviderProps) {
	return (
		<AuthClientContext.Provider value={props.client}>
			{props.children}
		</AuthClientContext.Provider>
	);
}

export function useAuthClient(): AuthClient {
	const client = useContext(AuthClientContext);
	if (!client) {
		throw new Error("useAuthClient must be used within <AuthProvider>.");
	}
	return client;
}

export interface SocialSignInOptions {
	// In-app path to land on once the OAuth redirect completes.
	callbackURL?: string;
}

// An OAuth-only native consumer signs in through Apple and Google; these wrap `signIn.social` so screens don't repeat the
// provider string. The server decides which providers are actually configured.
export function signInWithApple(
	client: AuthClient,
	options?: SocialSignInOptions,
) {
	return client.signIn.social({
		provider: "apple",
		callbackURL: options?.callbackURL,
	});
}

export function signInWithGoogle(
	client: AuthClient,
	options?: SocialSignInOptions,
) {
	return client.signIn.social({
		provider: "google",
		callbackURL: options?.callbackURL,
	});
}

// ── Email OTP sign-in ───────────────────────────────────────────────
//
// A passwordless email option alongside the social providers: the worker emails
// a one-time code (via the consumer's `sendOTP` callback), the user enters it,
// and a session is issued. No deep link or native module — works in Expo Go and
// before OAuth credentials exist. Enabled on the server by `emailOtp` (on by
// default); `emailOTPClient()` (wired above) exposes the client methods.

export function sendEmailOtp(client: AuthClient, email: string) {
	return client.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
}

export interface EmailOtpSignInOptions {
	email: string;
	otp: string;
	// Display name, used only when this email registers for the first time.
	name?: string;
}

export function signInWithEmailOtp(
	client: AuthClient,
	options: EmailOtpSignInOptions,
) {
	return client.signIn.emailOtp({
		email: options.email,
		otp: options.otp,
		...(options.name ? { name: options.name } : {}),
	});
}
