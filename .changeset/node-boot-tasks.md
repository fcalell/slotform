---
"@slotform/node": minor
"@slotform/db": minor
---

The source entry (`node .slotform/server.ts`) runs the same boot tasks as the bundle before services start, outside dev, so a source-run server applies its committed migrations at start. The slot `node.slots.bundleEntries` is `node.slots.bootEntries` (type `BootEntry`); a boot task names a file it reads by its copy's `to` through `copied(to)`.
