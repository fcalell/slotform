---
"@slotform/api": minor
"@slotform/node": minor
---

Readiness is read at `slotform build`, which `slotform deploy` runs first, instead of as a deploy check: the build stops with `WORKER_NOT_READY` naming each missing delivery callback. Node provides `api.slots.builtWorkerReadiness` too: it bundles the worker with the server bundle's settings and runs it in a child process, so a Node app is refused at build, not only at start.
