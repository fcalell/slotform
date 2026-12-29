# Cloudflare

## Static sites

With `react({ rendering: "static" })`, Workers serves the directory indexes and returns a 404 for a missing page. Supply `public/404.html` for a custom error page. A client-rendered app still falls back to its home page.

Use `cloudflare({ customDomain: true })` to attach `app.domain` to the production deployment. The zone must be in the deploying account. Do not repeat that hostname in `wrangler.toml`. Named environments declare their own routes. Without this option, only your Wrangler configuration sets routes.

## Before the first deploy

These steps need a person with access to the account.

1. Sign in with `pnpm exec wrangler login`, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. If the login
   reaches several accounts, put `account_id` in the root `wrangler.toml`.
2. If the app uses D1, create the database with `slotform db create`, and put its id in `db({ databaseId })`.
3. If the app has `src/worker/queue.ts`, create the queue under the name `.slotform/wrangler.toml` gives it:
   `pnpm exec wrangler queues create <name>`.
4. Set each name listed under `[secrets]` in `.slotform/wrangler.toml`:
   `pnpm exec wrangler secret put <NAME> --config .slotform/wrangler.toml`.
5. Run `pnpm run deploy`. Plain `pnpm deploy` is a command of pnpm's own.

## Traps

- **Paths in the root `wrangler.toml` start from `.slotform/`,** where wrangler reads the merged file. Prefix them
  with `../`.
- **An environment inherits no resource, secret, cron or route.** Declare each again under `[env.<name>]`, and
  repeat step 4 with `--env <name>`.
- **Declare a variable your code reads in `api({ env })`.** One written only in `.dev.vars` never reaches the
  worker.
- **Migrations run before the new worker is live,** so the old worker meets the new tables for a while. Dropping
  anything takes [several deploys](../../db/guide/destructive-change.md).
- **Crons do not fire locally.** Under `slotform dev`, ask for one:
  `curl "http://localhost:8787/cdn-cgi/local/scheduled?cron=0+7+*+*+*"`.
