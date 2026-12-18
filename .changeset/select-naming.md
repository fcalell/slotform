---
"@slotform/ui-core": major
"@slotform/react-ui": minor
"@slotform/query": minor
---

Derived data is `select()`: a selection's `.at(fn)` is `.select(fn)` (`api.x.get.query({ id }).select((x) => x.name)`), and `combine([a, b], fn)` is `select([a, b], fn)` from `@slotform/ui-core/read`.
