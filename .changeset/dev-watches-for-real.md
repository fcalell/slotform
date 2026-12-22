---
"@slotform/cli": minor
"@slotform/api": patch
"@slotform/db": patch
"@slotform/node": patch
"@slotform/react": patch
"@slotform/expo": patch
---

`slotform dev` generates again when an operation, a service, a web route or a phone route is added or removed, and applies a saved schema to the local database: no watcher on a folder had attached. A `WatcherSpec` is a `name`, a `path` from the app's root, which may not exist yet, and an optional `onEdit`; `paths`, `ignore`, `debounce` and `handler` are gone. A web route file added while the dev server runs is served without a restart.
