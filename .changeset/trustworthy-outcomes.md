---
"@slotform/api": minor
---

Breaking: The revision a versioned mutation answers is the one its own write produced. A mutation declaring `revisionField` returns `committed(result, revision)` (from its handler's options, or `@slotform/api/operation`) or its declared decision; a bare result is a type error, and the field must be a required string. The policy's `revision` reader is gone, and the executor no longer reads the target before or after the handler: the handler writes on the revision read and refuses as `conflict`.

Breaking: An operation's contract revision covers its input, result, decision (the policy's too), scope, paging and what it writes, so a change to any refuses an old client as `stale`. `settles` is gone. `operation.revision` reaches the policy, `worker.call` and `worker.callByName` take the `revision` a stored call was made against, an MCP tool lists it in `_meta["slotform/revision"]`, and an operation defined at run time that changes while a call is admitted refuses it.

Breaking: An exposed input, result or decision with a part JSON Schema cannot carry fails generation, naming the operation and the path; a result ending in `.transform()` was widened to anything before. A `date-time` string standing for a `z.date()` is read as a `Date` on every adapter, inside records, tuples and intersections too. An operation without `.input()` hands its handler no input.

Breaking: "Select all" is reviewed for one named mutation. A query declaring `selects: "tasks.archive"` answers `{ count, snapshot }` over the members its handler returns; `Selector` is `{ ids } | { query, except, snapshot }`, and `versionedSelector()` takes `{ ids, revisions }`. `chosen` is a mutation handler's option, which refuses a selection that changed or was reviewed over fifteen minutes ago as `conflict` before any write, an id out of reach included; `sqlMembers` takes `revision` and answers `unchanged(chosen)`, the condition of a write over every member or none, and `eachMember`'s `act` takes the member. A window answer no longer carries `membership`, and `@slotform/api/lib/membership` is gone.

`paginate`, `paginateWindow` and `sqlMembers` serve PostgreSQL as well as SQLite and D1, by the dialect of the column they are given. A cursor continues past a row's stored values, so a `bigint` beyond JavaScript's integers and a timestamp's microseconds keep their place. A window over a join that repeats a row pages it once, at its first place.

Breaking: A stream's frames are `StreamFrame`: `opened`, numbered `chunk`s of one run, then `ended`, or the refusal or failure that stopped it. A client's iterator yields `{ run, at, chunk }`, each once and in order, and throws a `StreamBrokenError` where chunks are missing or the connection ended early, which used to read as the end. `stream: "resumable"` declares a handler that continues a run after the position in `context.resume`; any other answers `unresumable`.

A call the endpoint turned away before any operation ran (a rate limit, an operation it does not serve, a native build below the floor) is an ordinary refusal to the client, where a mutation read as `unknown`. `callOperation` answers the revision a mutation produced and takes the `submission` it is sent under.
