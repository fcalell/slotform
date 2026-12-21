---
"@slotform/api": minor
"@slotform/query": minor
"@slotform/screens": patch
---

A mutation declares `revisionField`, the input field carrying the revision of its one `records` target the caller read; the policy's `revision` reads the current one before the handler runs, and a mismatch refuses as `conflict`. The client carries a revision its own earlier write left to later writes made from the same answer.
