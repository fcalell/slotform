---
"@slotform/ui-core": major
"@slotform/query": major
---

A scope travels through context, never a global registration. `ScopeBoundary` supplies its ids to the tree under it, and `useScoped(api)` from `@slotform/query/tanstack-query` is `api` bound to them: sibling boundaries never share a scope, and a mutation sends the scope it was made under, never the one standing at submit. The bare `api` fills no scope, so a scoped call on it outside `useScoped` names its id or throws. `registerScope`, `releaseScope` and `registeredScope` are removed; `useScopeIds` from `@slotform/ui-core/react/scope` reads the boundary's ids.
