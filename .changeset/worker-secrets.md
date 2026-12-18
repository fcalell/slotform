---
"@slotform/cloudflare": minor
---

The generated `wrangler.toml` declares every env var the app declares under `[secrets] required`, at the top level and in each `[env.<name>]`, so `wrangler types` types them without `.dev.vars` and Wrangler refuses a deploy that lacks one. `slotform dev` passes `SLOTFORM_DEV` with `--var`, since wrangler then loads only declared names from `.dev.vars`; the screens fixture config carries no `secrets` table.
