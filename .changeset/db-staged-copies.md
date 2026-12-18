---
"@slotform/db": patch
---

`slotform db generate` and `push` no longer rewrite drizzle-kit's SQL. The change is derived in stages: a table copy carries only the columns the table already has, a new column is added plain and its key, `NOT NULL` without a default and new constraints apply in one final copy (skipping an earlier copy of the same table), and a copied table's expression indexes are created after the copy, as written. A copied full-text content table gets its triggers and a rebuild only when the index already exists. A push compares expression indexes and check constraints with what the database stores, so an unchanged schema no longer recreates them, and a full-text index's view no longer collides with its own name or counts as a dropped view.
