---
"@slotform/ui-core": minor
"@slotform/query": minor
"@slotform/react-ui": minor
---

Reads bind to TanStack Query directly: the read port no longer carries hooks, and ui-core calls `useQueries`, `useInfiniteQuery` and `useMutation` itself (`@tanstack/react-query` is an optional peer of ui-core). `useNextPage(read)` is exported from `@slotform/ui-core/react/read`.
