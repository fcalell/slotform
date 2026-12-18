---
"@slotform/cloudflare": patch
---

A Cloudflare app without `api()` generates: the worker's handlers are read only when the API configures a worker, and without one `wrangler.toml` serves the client's assets with no `main`, `wrangler dev` does not start, and a fixture serve is not offered. A target with neither a worker, a custom `main` nor a client refuses at generate.
