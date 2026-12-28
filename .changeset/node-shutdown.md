---
"@slotform/node": patch
---

Stopping a server during startup waits for acquired resources to be released in reverse order. Stop and failed startup share a single shutdown, even if closing HTTP fails.
