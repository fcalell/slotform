---
"@slotform/api": minor
"@slotform/query": minor
---

Breaking: A cursor carries only the last row's id: the next page reads that row again under the same `where`, so no order value leaves the server, and refuses as `stale` when the row left the list; the client then reads the list again from its first page. `encodeCursor(id)` and `decodeCursor(cursor) -> id` replace the value-carrying forms, and `paginate`'s `columns` may exclude order columns.
