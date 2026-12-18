# The query provider

`QueryProvider` from `@slotform/query/tanstack-query` holds the app's query client and the port the read
hooks of `@slotform/ui-core/react/*` observe through (its hooks run TanStack Query; UI core never
imports it), with the plain functions (retry, an act's wording, a procedure's schema, abilities)
the UI components call. With
`query()` in the config, the generated web app is already wrapped in it. For Expo, mount `QueryProvider` once in the app layout above all reads. A tree drawn outside the provider (a portal of its own) takes the port's
`carry(children)` inside a `PortProvider` from `@slotform/ui-core/react/port`. With no provider
above, a read hook over plain values draws them, an act runs as it is, and a hook or function
that needs a read throws naming `QueryProvider`.

## The caller

The provider holds answers for one caller. When the session (`api.auth.session`) answers another
session id than it last did, or a signed-in caller's query or mutation refuses `unauthenticated`,
every other query is cancelled and reset and every pending mutation dropped, so the next account never
sees the previous answer; a live socket reopens under the new caller. A scoped query refused because
its scope is gone (a membership removed: `missing` with the issue on the scope key) resets every
answer of that scope, and a protected query that refuses keeps no answer. A live socket closed with
`authority lost` reads the session again and refreshes every observed query.

## listen: the phone's network and focus

`QueryProvider` takes `listen`, `{ online?, focus? }` (`QueryListeners` from
`@slotform/ui-core/listen`), each given the manager's setter and returning its cleanup, for a
platform with no window events. To pause reads offline and refresh on return, install `expo-network` and pass `listen` from `@slotform/query/net` to the phone provider. The web needs no listener.

A screen that shows the connection (an offline banner) reads `useOnline()` from
`@slotform/query/tanstack-query`: whether the network is reachable now, as these listeners report it,
which is also what holds a send as unreached.

**Check:** `pnpm check` passes.
