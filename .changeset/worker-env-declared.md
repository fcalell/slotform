---
"@slotform/cloudflare": minor
---

`Env` comes from the config alone: the generated `wrangler.toml` always writes `[secrets] required` (empty when nothing is declared), so `wrangler types` never infers a type from whatever `.dev.vars` holds and `wrangler dev` loads only declared names. `SLOTFORM_DEV` in any `[vars]` or `[secrets] required` fails generate, and the root `.dev.vars` no longer carries it, since `slotform dev` passes it as `--var`.
