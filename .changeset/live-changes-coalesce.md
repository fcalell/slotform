---
"@slotform/api": minor
---

`invalidateForWrites` keeps a query's fetch already in flight and refetches it once after, however many changes meet it meanwhile, instead of cancelling and restarting it on each change. A burst of live changes (a running conversation) no longer starves a read, nor holds open a mutation whose refresh met the same reads, so a send settles once its own refetch lands. `InvalidatableQueryClient` gains `refetchQueries` and `getQueryCache`, and `InvalidatableQuery` its `state.fetchStatus`, which TanStack's `QueryClient` already has.
