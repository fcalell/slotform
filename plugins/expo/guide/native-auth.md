# Signing in on the phone

The phone signs in against the same worker as the web, through `@slotform/auth/expo`. The
server side is one option; the client is a scaffolded file; a screen calls one helper per way of
signing in.

## The server

`auth({ expo: true })` adds Better Auth's Expo plugin to the worker, trusts the app's deep-link
scheme (`<scheme>://` and `<scheme>://*`) and sets the session cookies to `sameSite: "none"`,
since a phone client is always cross-site. The scheme is the one the app config registers:
`expo({ scheme })`, by default the slug of `app.name`.

## The client

`nativeUi()` scaffolds `src/lib/auth.ts` once, and the generated entry wraps the app in
`AuthProvider` with it, from `node_modules/@slotform/native-ui/templates/lib-auth.ts`: a
`createAuthClient` from `@slotform/auth/expo` over `expo-secure-store`.

Keep `scheme` and `cookiePrefix` imported from `.slotform/native-auth.ts`: it holds the scheme the app
config carries and the prefix the worker sets its cookies under. The client keeps only the
cookies under that prefix, so a hand-typed one that differs drops every session, silently, and
the app reads as signed out. `baseURL` is the worker's origin, the same `EXPO_PUBLIC_API_URL` as
[the API client](./api-client.md). It may be a function, `baseURL: () => server.url`, for an app
whose server is chosen while it runs: the client you hold stands in for the one built for the
address now, and builds a new one (with no session) when the address moves. Sign out of the old
server first.

## A sign-in screen

A screen reads the client with `useAuthClient()` and calls a helper with it.

```tsx
const client = useAuthClient();
await sendEmailOtp(client, email);
await signInWithEmailOtp(client, { email, otp });
```

| Helper | What it does |
| --- | --- |
| `sendEmailOtp(client, email)`, `signInWithEmailOtp(client, { email, otp, name? })` | Emails a code, then signs in with it; `name` is used only when the address registers. Needs the server's `emailOtp` (on by default) and a `sendOTP` callback in `src/worker/plugins/auth.ts`. Needs no scheme and no native module. |
| `signInWithGoogle(client, { callbackURL? })`, `signInWithApple(client, { callbackURL? })` | Opens the system browser for the provider, returning to `callbackURL` in the app. |
| `signInWithGoogleNative(client, { webClientId, iosClientId?, scopes?, offlineAccess? })`, from `@slotform/auth/expo/google` | The OS account sheet through `@react-native-google-signin/google-signin`, then the ID token to the worker. `webClientId` is the worker's `GOOGLE_CLIENT_ID`. |
| `signInWithAppleNative(client, { nonce?, requestedScopes? })`, from `@slotform/auth/expo/apple` | The iOS Apple sheet through `expo-apple-authentication`, forwarding the name and email Apple sends only on the first sign-in; on Android it opens the browser flow. |

The other helpers come from `@slotform/auth/expo`. A native helper's subpath imports its module, so
an app imports it only with that module installed and listed in `expo({ configPlugins })`, and so a
development build ([builds](./builds.md)); an app on the browser flow imports neither and installs
neither.

Which providers the worker accepts is the server's `socialProviders`. The code step draws with code
`Input` in the step's field, and its look is the voice page's (ui-core's `guide/voice.md`).
