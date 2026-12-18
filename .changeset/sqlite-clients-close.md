---
"@slotform/db": minor
---

On the node target the db plugin adds the `db` service (`sqliteClients` from `@slotform/db/runtime/sqlite`): it starts before the app's services and, when the server stops, optimizes and closes every SQLite connection the process opened, after those services have released. `@slotform/db/sqlite` exports `closeClients()`; a process that exits without a server stop still closes them on exit.
