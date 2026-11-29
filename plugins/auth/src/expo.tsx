import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient as createBetterAuthClient } from "better-auth/react";
import { createContext, type ReactNode, useContext } from "react";

type ExpoClientStorage = NonNullable<
	Parameters<typeof expoClient>[0]
>["storage"];

export interface AuthClientConfig {
	baseURL: string | (() => string);
	scheme: string;
	storage: ExpoClientStorage;
	storagePrefix?: string;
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
			emailOTPClient(),
		],
	});
}

export type AuthClient = ReturnType<typeof build>;

export function createAuthClient(config: AuthClientConfig): AuthClient {
	const { baseURL } = config;
	if (typeof baseURL === "string") return build(config, baseURL);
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
	callbackURL?: string;
}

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

export function sendEmailOtp(client: AuthClient, email: string) {
	return client.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
}

export interface EmailOtpSignInOptions {
	email: string;
	otp: string;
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
