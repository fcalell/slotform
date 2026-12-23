# The phone's API client

`src/lib/api.ts` is the phone app's typed client for the worker's procedures. `slotform init` (or
`slotform add expo`) writes it once and it is yours from then on; queries, mutations and cache
invalidation work as on the web (`node_modules/@slotform/api/guide/client.md`). The starter
(`node_modules/@slotform/expo/templates/lib-api.ts`) exports `apiFor(destination, session?)`: a
`createApi<AppRouter>` over the destination's RPC URL (`rpcUrl`, from `api({ prefix })`) and its
`fetch`. `AppRouter` is the type `.slotform/native` re-exports from the server the app is typed by:
`.slotform/worker` for the app's own operations, `.slotform/server` under `api({ server })`. It is
type-only, so no server code (or its Node or Workers dependencies) enters the app bundle.

A phone sends its session itself, as Better Auth's Expo client requires: pass the destination's
[auth client](./native-auth.md#the-client) as `session`, and every call carries
`await client.getCookie()` as its `Cookie` header with `credentials: "omit"`. Without it, a
signed-in phone calls every operation as a visitor.

The template imports `@slotform/query/tanstack-query`. Include `query()` with `api()` and mount the provider as described in `node_modules/@slotform/query/guide/provider.md`. A screen can use `useQuery(api.projects.list.query({ organizationId }))` for a matching procedure. The app renders the result and its loading and failure states.

A client of a separate server project (`api({ server })`, `node_modules/@slotform/api/guide/config.md`) needs no edit: `.slotform/native` re-exports that server's type.

## The server

With `api()` configured, `.slotform/native.ts`, generated, holds what the app knows of its server: `destinations`, the
server the app talks to now, starting at `EXPO_PUBLIC_API_URL` or, unset, the dev origin of the
app's own target (`http://localhost:8787` on Cloudflare, the node server's port on Node; a client of
another app's server has none and requires the variable); `rpcUrl(destination)`; `scheme`; and
`authStoragePrefix(destination)`. Expo inlines `EXPO_PUBLIC_*` variables into the bundle at build
time: never put a secret in one. An emulator reaches a dev origin on `localhost` through
`adb reverse tcp:8787 tcp:8787` ([the render page](./phone-render.md)); a device on the LAN needs the
variable set to the machine's LAN address.

An app without `api()` has no server: no `.slotform/native.ts`, no `DestinationRoot` and no
`src/lib/api.ts`, and it installs none of the server's packages. `src/lib/api.ts` is scaffolded once
the app has both `api()` and `query()`.

A destination (`@slotform/expo/client`) is one server and everything the app keeps for it:

| Part | What it does |
| --- | --- |
| `origin`, `key` | The server (`https` in a production build; `http` is for development), and a storage-safe name of its whole origin for per-server keys. |
| `fetch` | Stamps the version headers, refuses to send once the app has left the server, and rejects an answer that lands after it left (`DestinationLeft`), so a pending mutation's confirmation never shows against the next server. |
| `updateRequired` | Set by the server's `426` and kept for that server, mounted or not ([the update wall](./version-gate.md#the-update-wall)). |
| `signal` | Aborted when the app leaves the server. |

`destinations.switchTo(origin)` leaves the current server (aborting its requests) and makes another
current. The generated entry mounts `DestinationRoot` outermost, so a switch remounts every provider
and screen: the query cache, the auth client and the screens start fresh against the new server.
Build the API with `apiFor(useDestination(destinations))` where the query provider mounts. A
submission made against one server is never sent to another: the old `fetch` refuses it.

## The version headers

Every request through a destination's `fetch` carries the build number and platform
(`expo-application`'s `nativeBuildVersion` and `Platform.OS`, left out when either is unknown),
whether or not the server sets a floor, so the [version gate](./version-gate.md) can turn on later
without a client release.
