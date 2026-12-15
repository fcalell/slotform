---
"@slotform/api": minor
"@slotform/query": minor
---

A mutation resolves once the active reads its writes meet have refetched, so an act's done toast and its sheet's close land on the screen it changed rather than before the refetch; a stream read it meets restarts without holding the act. `invalidateForWrites` returns that promise, `readsMeet` and `recordedWrites` replace `handleMutationSuccess`, and `InvalidatableQueryClient.invalidateQueries` returns a promise.
