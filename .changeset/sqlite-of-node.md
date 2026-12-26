---
"@slotform/db": minor
"@slotform/cli": minor
---

Breaking: SQLite is Node's own (`node:sqlite`), in the server and in every `slotform db` command, on D1 too. Remove `better-sqlite3` and `@types/better-sqlite3` from the app, and `better-sqlite3` from `allowBuilds`. Values, transactions and the `code` of an error (`SQLITE_CONSTRAINT_UNIQUE`) are the same. An integer past 2^53 now throws when it is read as a number, where it was rounded before. `context.db` is typed as Drizzle's `BaseSQLiteDatabase` instead of `BetterSQLite3Database`.
