---
"@slotform/query": minor
---

`notRun(error)` says that a failed mutation certainly did not run, and why: `unsent` (it never left the client) or `answered` (the server applied nothing). Its `again()` sends it once more, as the same submission where it was never sent and as a new one where the server already answered. It is undefined where the answer was lost. An act stopped because the server is out of reach now offers Retry, and a Retry after a proven failure is no longer answered as a duplicate.
