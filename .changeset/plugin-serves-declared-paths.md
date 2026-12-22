---
"@slotform/cli": minor
"@slotform/api": minor
"@slotform/auth": minor
---

A runtime plugin answers requests through `serve: { paths, fetch }` in place of `fetch`: its paths are declared, an overlap with another plugin or the app's operations stops the start, and the app's `useAfterContext` middleware runs before it.
