---
"@slotform/api": minor
"@slotform/node": minor
"@slotform/query": minor
---

One app can speak to several installations of its server at once. `createApi` and `createWsClient` take `installation`, a name for the one they reach: it is part of every query's key, so two installations never share an answer, and each keeps its own caller, write queue and reach. A write refreshes only what was read from the installation it was made on, a session that ends clears only that one's answers, and a lost connection holds only its writes. `callerLost` and `authorityMoved` take the name, and `onCallerChange` passes it.

`invalidateForWrites(client, change)` takes the change as one object, `{ writes, records, scope, installation }`. A read or a change whose scope id is not known meets every id of that scope. `scoped(api, ids)` lets a mutation whose scope is not among the ids pass, as it did a query. A `SubmissionStatus` is given where the submission was sent. `fetchNext` (`@slotform/query/read`) loads a pages read's next page outside its hook.
