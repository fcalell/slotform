# The phone's API client

`src/lib/api.ts` is the phone app's typed client for the worker's procedures. `slotform init` (or
`slotform add expo`) writes it once and it is yours from then on; queries, mutations and cache
invalidation work as on the web (`node_modules/@slotform/api/guide/client.md`). The
starter it is written from is `node_modules/@slotform/expo/templates/lib-api.ts`: a
`createClient<AppRouter>` whose `fetch` is `createVersionGatedFetch()`, wrapped as
`orpc = createApiQueryUtils(client)`. It imports `AppRouter` from `.slotform/worker` type-only, so no
worker code (or its Node or Workers dependencies) enters the app bundle; the app's type-check
reads the type from the worker project's declarations (`.slotform/types/`).

The template imports `@slotform/query/tanstack-query`. Include `query()` with `api()` and mount the provider as described in `node_modules/@slotform/query/guide/provider.md`. A screen can use `useQuery(orpc.projects.list.queryOptions({ organizationId }))` for a matching procedure. The app renders the result and its loading and failure states.

If `api({ server })` points at a separate server project, use the generated `.slotform/server` type export instead of the template's local worker import. See `node_modules/@slotform/api/guide/config.md`.

## The URL

Set `EXPO_PUBLIC_API_URL` in `.env` to the deployed worker's origin. Unset, the client calls
`http://localhost:8787`, the local worker under `slotform dev`. An Android emulator or a physical
device has its own `localhost`, so the fallback reaches the worker only when something carries the
port over. A device on the LAN needs `EXPO_PUBLIC_API_URL` set to the machine's LAN address. An
emulator needs no URL when `adb reverse tcp:8787 tcp:8787` carries its port 8787 to the worker
([the render page](./phone-render.md)); without the reverse, set the variable. Expo inlines `EXPO_PUBLIC_*` variables into the bundle at
build time: never put a secret in one. A server chosen while the app runs
(typed at sign-in) is `url: () => server.url` (`createClient`) and `baseURL: () => server.url`
(`createAuthClient`): each is read on every use, so changing the address needs no restart.

## The version headers

`createVersionGatedFetch()` stamps the build number and platform on every request, whether or
not a floor is set, so the [version gate](./version-gate.md) can turn on later without a client
release. `createVersionGatedFetch(base?)` from `@slotform/expo/client` wraps `fetch` (the
global unless given): it merges the two headers, read from `expo-application`'s
`nativeBuildVersion` and `Platform.OS` and left out when either is unknown, into each request's
own. A `426` notifies subscribers. The app owns the [update wall](./version-gate.md#the-update-wall).
