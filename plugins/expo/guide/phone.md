# The phone app

What the types, the command help and the errors do not say.

## Reaching the server

- **`EXPO_PUBLIC_*` values are readable in the shipped app.** Never put a secret in one.
- **On a phone, `localhost` is the phone.** Set `EXPO_PUBLIC_API_URL` to your machine's address on the network.
  An emulator can use `adb reverse tcp:8787 tcp:8787` instead.
- **Pass the auth client to `apiFor(destination, session)`.** Without it every call is a visitor's, even when the
  person is signed in.
- **`cookiePrefix` in `createAuthClient` matches the server's `auth({ cookies: { prefix } })`.** When they differ,
  sign-in works and the app still looks signed out.
- **Build one auth client per destination,** with `destination.fetch` and `authStoragePrefix(destination)`, below
  `DestinationRoot`. That keeps one server's session from reaching another.
- **Mount `QueryProvider` yourself,** and give it `listen` from `@slotform/query/net` with `expo-network`
  installed. A phone has no browser events to tell the reads it is offline or back.
- **Apple sends a person's name and email only on their first sign-in.** Save them then.

## Builds

- **A new native module, config plugin or font needs a new build.** A JavaScript change does not. Expo Go has
  none of them, so use a development build.
- **After adding to `configPlugins`, install the package too.** `slotform generate` writes the config, not the
  dependency.
- **Do not edit `ios/` or `android/`.** They are generated again from the config.
- **Settle `app.json` before the first release.** The stores tie the app to its bundle identifier and Android
  package. Deep links and sign-in redirects use its scheme.

## Old builds

- **An app in a store cannot be reloaded.** When an API change breaks old builds, raise `api({ minNativeBuild })`
  in the same change. Those builds then get `426`, and `useUpdateRequired(destination)` turns true: draw the
  screen that asks for the update.
- **Add `ios.appStoreUrl` to `app.json` as soon as the app has an App Store record.** A build carries the config
  it was made with, so an older one has no store link to open.
