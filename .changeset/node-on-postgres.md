---
"@slotform/db": minor
"@slotform/auth": minor
"@slotform/node": minor
"@slotform/screens": minor
"@slotform/cloudflare": patch
---

A Node app runs on PostgreSQL 16 or later: `db({ dialect: "postgres", urlVar: "DATABASE_URL" })`, with its own types from `@slotform/db/orm/postgres`, the auth tables from `@slotform/auth/schema/postgres`, one bounded pool per process, read-only transactions behind a query's `context.db`, every `slotform db` command, and the seeded server on a scratch database. The server checks the applied migrations at boot and never applies them: `slotform db apply` or `applyPostgresMigrations` does, as the role that owns the schema.

Breaking: under `node()`, `db()` names its `dialect` (`db({ dialect: "sqlite", path })`), and `better-sqlite3` or `pg` is the app's own dependency. `scopesOf` is no longer exported from `@slotform/auth/schema/oauth`. A scope's `table` is `null` for the organization.

The device limit and an organization's last owner are decided inside the write, on every database, so calls at once on several servers admit one. A held WebSocket reads its credentials again every 30 seconds and closes when access ended on another server. On Workers, a client that leaves a stream aborts the handler's `signal`.
