---
"@slotform/api": minor
"@slotform/db": minor
---

Import `paginate`, `paginateWindow`, `ordersOf`, `sqlMembers` and their SQL options and column types from `@slotform/db/queries`. The API no longer requires Drizzle. Keep importing the cursor codec, result types and generic selection helpers from their existing API paths. Database configuration, migration files and wire formats are unchanged.
