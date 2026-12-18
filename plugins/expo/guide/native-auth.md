# Signing in on the phone

The phone signs in against the same worker as the web, through `@slotform/auth/expo`. The
server side is one option; the app supplies the client; a screen calls one helper per way of
signing in.

## The server

`auth({ expo: true })` adds Better Auth's Expo plugin to the worker, trusts the app's deep-link
scheme (`<scheme>://` and `<scheme>://*`) and sets the session cookies to `sameSite: "none"`,
since a phone client is always cross-site. The scheme is `app.json`'s `expo.scheme` ([the app's identity](./options.md#the-apps-identity)). In a separate server project without the Expo plugin, set `auth({ expo: { scheme } })` to match the phone app.

`slotform add auth` in an app with `expo()` asks whether the phone signs in and, without a terminal,
answers yes. With `expo: true` and `expo()` configured, auth installs the Expo modules
`@better-auth/expo` needs (`expo-secure-store`, `expo-web-browser`, `expo-linking`, `expo-constants`,
`expo-network`) at the SDK's versions, and the app config lists their config plugins.

## The client

Build one auth client per server, from the [destination](./api-client.md#the-server) the app talks to,
with `createAuthClient` from `@slotform/auth/expo`:

```tsx
const client = createAuthClient({
  baseURL: destination.origin,
  fetch: destination.fetch,
  scheme,
  storagePrefix: authStoragePrefix(destination),
  storage: SecureStore,
  cookiePrefix: "app",
});
```

`scheme`, `authStoragePrefix` and the destination come from `.slotform/native`. The storage prefix
names the server, so the session one server issued stays in its own secure-store keys and is never
sent to another; switching back finds it again. `destination.fetch` drops an answer that lands after a
switch. Match the worker's cookie prefix exactly or the app may appear signed out. Mount
`AuthProvider` from the same package with that client above the sign-in screens, inside the
entry's `DestinationRoot`, so a switch remounts it with the new server's client: build it in the component that mounts the provider,
`useState(() => createAuthClient({ ... }))` with `useDestination(destinations)`. The Expo plugin does not scaffold the auth client or mount the
provider.

The API calls carry the session only through this client: build the query provider's API below
`AuthProvider` with `apiFor(destination, useAuthClient())` ([the API client](./api-client.md)).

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

Which providers the worker accepts is the server's `socialProviders`. The app supplies the code input and sign-in screen.
