# The query provider

`QueryProvider` from `@slotform/query/tanstack-query` holds the app's query client and the port the read
hooks of `@slotform/ui-core/react/*` observe through (its hooks run TanStack Query; UI core never
imports it), with the plain functions (retry, an act's wording, a procedure's schema, abilities)
the UI components call. With
`query()` in the config, the generated web app is already wrapped in it. For Expo, mount `QueryProvider` once in the app layout above all reads. A tree drawn outside the provider (a portal of its own) takes the port's
`carry(children)` inside a `PortProvider` from `@slotform/ui-core/react/port`. With no provider
above, a read hook over plain values draws them, an act runs as it is, and a hook or function
that needs a read throws naming `QueryProvider`.

## listen: the phone's network and focus

`QueryProvider` takes `listen`, `{ online?, focus? }` (`QueryListeners` from
`@slotform/ui-core/listen`), each given the manager's setter and returning its cleanup, for a
platform with no window events. To pause reads offline and refresh on return, install `expo-network` and pass `listen` from `@slotform/query/net` to the phone provider. The web needs no listener.

**Check:** `pnpm check` passes.
