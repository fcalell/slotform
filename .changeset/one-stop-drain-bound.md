---
"@slotform/node": minor
---

A stop drains within one bound. A service sets it at run time with `ctx.drain(() => ms)` (the longest a service sets replaces `bounds.drain`), the running requests get up to it, and each release is called with `left`, the milliseconds that remain of it, so a release that drains work never adds a second wait. `Release` is `(left: number) => void | Promise<void>`.
