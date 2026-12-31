---
"@slotform/query": patch
---

A read asked from an act (`port.ask`) is asked again when the cache drops it on the way, as it does when the reader's rights change. Before, the act failed with a cancelled read.
