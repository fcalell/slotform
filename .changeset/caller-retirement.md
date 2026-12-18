---
"@slotform/query": minor
"@slotform/node": minor
"@slotform/api": minor
---

The client retires the previous caller: a new session id or an `unauthenticated` refusal cancels and resets every query but the session and drops pending mutations, a scope the caller lost (`noSuch(scope, at)`) resets that scope's answers, and a live socket closed `authority lost` reads the session again and reopens under the new caller.
