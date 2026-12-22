---
"@slotform/cli": minor
"@slotform/api": minor
"@slotform/db": minor
---

A query's handler gets a database it cannot write with: `insert`, `update`, `delete`, `run` and `transaction` throw. A runtime plugin gives its own read-only part of the context through `reading`.
