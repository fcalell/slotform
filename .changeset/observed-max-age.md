---
"@slotform/api": minor
"@slotform/query": minor
---

A query may declare `lifetime: { maxAge }` (milliseconds): it is `observed`, and its answer is cleared once older than `maxAge` since its fetch, whether or not a refresh answered, and asked again while a view observes it. The descriptor carries `maxAge` (`null` when undeclared).
