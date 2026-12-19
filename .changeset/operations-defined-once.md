---
"@slotform/api": minor
"@slotform/auth": minor
"@slotform/cli": minor
"@slotform/node": minor
"@slotform/expo": minor
---

Breaking: An operation is defined once with `query(config)` or `mutation(config)` from `virtual:slotform-operations` (was `procedure(config)` from `virtual:slotform-procedure`), then `.input()`, `.output()`, a mutation's `.decision()` and `.run(handler)` (was `.query(handler)` or `.mutation(handler)`). One executor runs it on the client, MCP, the CLI and direct calls, answering a typed outcome. An exposed query declares its output; a mutation without one answers `null` everywhere. A plugin's `routes(operations)` receives `{ query, mutation }`. Auth declares the output of every query and of the mutations a caller reads: the session answers without its token, beside any field a custom session adds.
