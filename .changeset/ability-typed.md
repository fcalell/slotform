---
"@slotform/auth": minor
"@slotform/query": minor
"@slotform/api": minor
---

An ability keeps its type from server to client: `packAbility` returns `PackedRuleSet<Tuple>` and `useAbility`/`ability` given those rules return an ability typed by the server's `defineAbility`, so a misspelt action or subject is a type error. `PackedRules` is renamed `PackedRuleSet`.
