---
"@slotform/cloudflare": patch
"@slotform/db": patch
"@slotform/node": patch
---

A deploy to a wrangler environment that binds fewer stores than the top level is refused, naming them. A Worker whose database binding is not a D1 database says so as it starts. A Node build with nothing to run fails instead of writing nothing.
