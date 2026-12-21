---
"@slotform/query": minor
---

Sends that write the same entity in the same scope reach the server in the order they were made: each waits until the earlier one settled, whatever its outcome. `createLanes` from `@slotform/query/send` is the ordering.
