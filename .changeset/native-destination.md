---
"@slotform/expo": minor
"@slotform/api": minor
"@slotform/auth": minor
---

Breaking: The phone talks to a destination, one server and everything kept for it. `@slotform/expo/client` exports `createDestinations(origin)`: each destination has its `fetch` (stamps the build headers, refuses to send once the app has left the server, and rejects an answer that lands after a switch with `DestinationLeft`), a storage-safe `key`, `updateRequired` set by the server's `426` and kept per server, and a `signal`. The generated entry mounts `DestinationRoot` outermost, so a switch remounts providers, caches and screens. `createVersionGatedFetch` and `onUpdateRequired` are gone.

`.slotform/native.ts` is generated from the configured RPC prefix and the target's dev origin: `destinations`, `rpcUrl(destination)`, `scheme` and `authStoragePrefix(destination)`; the `src/lib/api.ts` starter exports `apiFor(destination)`.

The version floor is the serving API's: `api({ minNativeBuild })` walls the RPC endpoint on Node and Workers alike, from `@slotform/api/version-gate`. `expo({ minNativeBuild })`, `@slotform/expo/version-gate` and the `VERSION_GATE_METRICS` Analytics Engine binding are removed, and `@slotform/expo` no longer depends on `@slotform/cloudflare`.

The app's identity is `app.json`, written once at init: name, slug, scheme, bundle identifier and package no longer follow `app.name` or `app.domain` after that. `expo({ scheme })` and `expo({ appStoreId })` are removed: set `expo.scheme` and `ios.appStoreUrl` in `app.json`.

`@slotform/auth/expo`'s `createAuthClient` takes a fixed `baseURL` and an optional `fetch`; build one per destination with its own `storagePrefix`, so one server's session is never sent to another.

The most recently created API client is the registered one, so `useAbility` follows a switch.
