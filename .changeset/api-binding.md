---
"@slotform/api": minor
"@slotform/query": minor
"@slotform/ui-core": minor
"@slotform/react-ui": minor
"@slotform/expo": minor
"@slotform/screens": minor
---

Breaking: The app's client is `api`, from `createApi<AppRouter>(config)`: `api.x.y.query(input)` is a `Query` paged by the operation's declaration, `api.x.y.mutation()` a `Mutation`, `useQuery(query)` the state `{ data, status, error, refreshing }`, `useMutation(mutation)` the send, `useRefresh()` an explicit refresh. `Read`, `useRead`, `createApiQueryUtils`, `ProcedureCall` and the re-exported TanStack hooks are gone. The generated schema carries each operation's `reads`, `writes` and new query `lifetime` (`"observed"` answers are never preloaded, kept after their last observer or drawn stale); the `x-slotform-reads`/`x-slotform-writes` headers and `skipAutoInvalidation` are removed. A mutation that may have applied refreshes what its writes meet within its scope id, and a send repeated after an unknown outcome carries the same submission id.
