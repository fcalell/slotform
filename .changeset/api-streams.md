---
"@slotform/api": minor
"@slotform/query": minor
"@slotform/screens": minor
---

A query declared `stream: true` streams: its handler is an `async function*` that yields chunks and reads `signal`, each chunk projected by the policy and validated against `.output()`. The client's call resolves once the server opened the stream (every check before the handler passed) with an iterator of chunks, and `api.x.y.query(input, { onDone })` is a `StreamRead` of the chunks so far for a `Thread`'s `reply`. A stream is client-only: one exposed to MCP, paged or with a `lifetime` is a type error and a generation diagnostic. A direct `worker.call` and `slotform api call` collect the chunks into one result. Descriptors carry `stream`. A screens fixture for a stream returns its chunks, as an array or an async iterable. `streamRead` accepts `skipToken` and `meta`.
