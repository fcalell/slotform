---
"@slotform/api": patch
"@slotform/cloudflare": patch
---

`api()` owns a worker from the moment it is configured, answering no operation until the first route file; only a client of another app's server (`api({ server })`) owns none. `init --plugins cloudflare,api` and an app that adds `node` before any route now generate and type-check. Cloudflare's refusal of an empty target names the client case.
