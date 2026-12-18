# Deploy to Cloudflare

`slotform deploy` ships the worker, and with `vite()` the web client, to Cloudflare Workers. Work the steps in order; each names the
page it needs and ends with its check.

## What `slotform deploy` does

1. Runs `slotform build`, which regenerates `.slotform/`, builds the web client to `dist/client` and
   writes `dist/client/_headers`, which makes every asset unframeable (`frame-ancestors 'none'`,
   `X-Frame-Options: DENY`): a Slotform app is never framed and has no option to be. A
   `public/_headers` fails the build; remove it.
2. Runs every pre-deploy check. With a D1 database: a placeholder `databaseId` or a failing
   `slotform db check` (an incomplete migration set, a schema change with no committed migration,
   a full-text index left without its triggers, a migration that does not apply) stops the deploy
   here.
3. Lists the plan (the committed migrations, each with what it drops, then every deploy step) for the named environment and asks
   to proceed. Without a terminal it refuses unless `--yes` approves the plan; with no deploy step it
   refuses (a Node app ships its bundle instead).
4. Applies the pending migrations to the remote database, then `src/schema/seed.ts` when it
   exists: an upsert of the seeded rows, and a prune of the rows it does not list only when the
   seed exports `prune = true` (`plugins/db/guide/seed.md`).
5. Runs `wrangler deploy --config .slotform/wrangler.toml` (with `--env <name>` for an environment), which uploads the worker and, with
   `vite()`, `dist/client` as its static assets. Without `api()` there is no worker and the deploy serves the assets alone. The worker answers its own paths (`/rpc/*`,
   `/api/auth/*`); any other path is a file from `dist/client`, else its `index.html`.

## 1. Sign in to Cloudflare

Run `pnpm exec wrangler login`, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` where
the deploy runs. Put `account_id` in the root `wrangler.toml` when the login reaches more than
one account. Page: [wrangler](./wrangler.md).

**Check:** `pnpm exec wrangler whoami` names the account.

## 2. Point at real resources

`db({ databaseId })` holds the remote database's id, never a placeholder. A route
or a custom domain goes in the root `wrangler.toml` as `[[routes]]`. With `src/worker/queue.ts`, create
the app's queue once before the first deploy, under the name `slotform generate` writes as the `queue`
in `.slotform/wrangler.toml` (`app.name` lowercased, every other character run a `-`):
`pnpm exec wrangler queues create <that name>`. Queues and Browser
Rendering need a Workers plan that offers them. Page: [wrangler](./wrangler.md).

**Check:** `slotform generate` exits cleanly, and `.slotform/wrangler.toml` names the database id and
the routes; with a queue, `pnpm exec wrangler queues list` names it.

## 3. Set every secret

Each declared env var's production value is a secret, set once per var. List them from `[secrets] required` in `.slotform/wrangler.toml` and set each:

```bash
pnpm exec wrangler secret put AUTH_SECRET --config .slotform/wrangler.toml
```

`AUTH_SECRET` is 32 characters or more; `APP_URL` is the app's public `https://` URL. Page: auth's
config page (`node_modules/@slotform/auth/guide/config.md`) for auth's vars.

**Check:** `pnpm exec wrangler secret list --config .slotform/wrangler.toml` lists every var.

## A preview environment

`slotform deploy --env preview` deploys a separate Worker (Wrangler names it `<name>-preview`) from an
`[env.preview]` table of the root `wrangler.toml`. It never reaches what production uses:

- Every binding a plugin adds that names a resource (D1, KV, R2, queue, Analytics Engine dataset)
  must be declared again under `[[env.preview.<table>]]` with the same binding name and its own id;
  a missing one or the production id fails `slotform generate`.
- Rate limiters get a namespace of their own; the framework's vars are copied, secrets are not:
  set each with `wrangler secret put <NAME> --env preview`. Every declared secret is required in
  each environment, so Wrangler refuses a deploy that lacks one.
- Crons and routes are off unless `[env.preview]` declares its own, so no schedule runs and no
  production route moves.
- `db` reviews the seed against the environment's D1 and applies migrations and the seed there,
  through the binding Wrangler resolves under `--env`.
- An `--env` the root `wrangler.toml` does not declare refuses the deploy before any step runs,
  since Wrangler would otherwise fall back to the production Worker and its resources.

## 4. Deploy

Commit the migrations, then run `pnpm run deploy` (`pnpm deploy` is pnpm's own command), or
`pnpm run deploy --env preview` for an environment.

**Check:** the deploy ends with `Deployed to production` (or the environment), and a request to the worker answers: one with a
missing secret fails its first request with `Missing env var: <NAME>`.
