---
"@slotform/node": patch
"@slotform/cloudflare": patch
---

Node dev watches `src` and the generated server modules only, so an install that touches `node_modules` no longer restarts the server. Cloudflare mirrors `.dev.vars` into `.slotform/dev.vars` and hands it to `wrangler dev` with `--env-file`: the generated `wrangler.toml` run by hand reads no dev value.
