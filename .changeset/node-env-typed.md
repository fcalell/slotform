---
"@slotform/node": minor
"@slotform/api": patch
---

On node, `context.env` is typed from the declared `env` vars (each a required string), the facts the worker asserts before serving, instead of `unknown`.
