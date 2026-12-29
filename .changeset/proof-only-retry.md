---
"@slotform/query": minor
---

`attemptOf(error)` no longer exposes `again`. Use `notRun(error)?.again()` only when the error proves the write did not run. Check and reconnect share proof for the original caller without keeping the write input in the queue. A submission status callback can return `undefined` to omit Check for an unsupported destination.
