---
"@slotform/db": patch
---

A database client is held per target and schema: another schema on the same SQLite file or D1 binding gets its own client over the shared connection, and a connection whose pragmas fail is closed.
