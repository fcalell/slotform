---
"@slotform/cli": minor
"@slotform/api": patch
"@slotform/db": minor
"@slotform/cloudflare": minor
---

Breaking: `slotform deploy --env <name>` deploys a named environment and `--yes` approves the plan without a terminal. A deploy step's `run(target)` receives the `DeployTarget`, and a deploy check is now `{ plugin, review(target) }`: `review` throws to refuse before any step runs or returns a `DeployPlan` to show (the unused `action` is gone). Cloudflare refuses an environment the root `wrangler.toml` does not declare; db reviews the seed against that environment's D1 and applies migrations and the seed there instead of refusing `--env`.
