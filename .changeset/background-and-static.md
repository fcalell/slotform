---
"@slotform/api": patch
"@slotform/node": patch
---

A Worker whose only work is `src/worker/queue.ts` or `scheduled.ts` builds without a route; `policy.ts` and `provided.ts` still need operations. On Node, a client with no worker or service is served as a static host.
