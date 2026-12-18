---
"@slotform/db": minor
"@slotform/cli": patch
---

Breaking: The database's dialect follows the server: `cloudflare()` runs D1 and `node()` runs SQLite, so `db()` drops its `dialect` option and requires one of them. `databaseId` defaults to the placeholder a deploy refuses and `path` to `./data/app.sqlite`, so `slotform init --plugins cloudflare,db,api,auth` runs without a terminal. `slotform init` installs the dependencies its plugins add before it generates.
