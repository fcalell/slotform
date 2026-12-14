# Reads bind to TanStack Query

ui-core's read hooks call TanStack Query themselves: `useSelections`, `usePainted`,
`useDrawsFailure` and `useFrameRead` observe their reads with `useQueries`, `useWindow` and
`useWindowMore` with `useQuery`, and `useNextPage` with `useInfiniteQuery`, each on the client
`QueryProvider` holds. A read's `options` is `ReadOptions` (TanStack's query or infinite-query
options) and its answer is `ReadAnswer` (a `Pick` of TanStack's observer result), both declared in
`@slotform/ui-core/read`; `@tanstack/react-query` is ui-core's peer. The `ReadPort` that
`QueryProvider` puts in context holds plain functions only: whether a fetch is a next page's,
retry, loading a window's pages, waiting for fetches to settle, running an act, carrying the
client into a portal, wording a failed act, a procedure's schema, abilities and warming a route.

**Why.** The port carried four hooks as fields, and React's rules forbid passing hooks around as
values: a hook is called inline in the component that uses it. There is one binding, TanStack
Query, and every UI consumer installs `@slotform/query`, so the seam varied nothing while it
copied TanStack's result type by hand and merged the options into `Read` by declaration merging.

**Trade-off.** ui-core's React hooks cannot run on another query library without a rewrite, and a
screen drawn without `QueryProvider` throws on its first read hook, even over plain values, with
TanStack Query's missing-client error rather than one naming `QueryProvider`.
