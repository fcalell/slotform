---
"@slotform/db": patch
---

The local D1 reset and seed reach the binding through wrangler's `getPlatformProxy` instead of the `wrangler d1 execute` CLI: each applies as one batch with foreign keys deferred, and each reads the D1 again first and refuses, changing nothing, when it changed since the review.
