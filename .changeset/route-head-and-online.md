---
"@slotform/query": minor
"@slotform/ui-core": minor
---

`hold()` (`@slotform/query/preload`) starts a route's reads as `preload()` does and settles once each answered or failed, so a loader can wait for a route's head without reaching TanStack. `useOnline()` reads whether the network is reachable now through the read port, so an offline banner needs no `onlineManager`.
