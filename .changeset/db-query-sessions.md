---
"@slotform/db": patch
---

Queries on SQLite and D1 reject writes through Drizzle's common table expressions, including writes that return rows. SQLite still accepts raw reads. D1 queries require read builders and can batch only reads from their own client.
