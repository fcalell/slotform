# @slotform/cloudflare

## 0.5.0

### Patch Changes

- Updated dependencies [c24520b]
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [e60124c]
- Updated dependencies [c24520b]
  - @slotform/api@0.5.0
  - @slotform/cli@0.5.0
  - @slotform/screens@0.5.0
  - @slotform/vite@0.5.0

## 0.4.0

### Minor Changes

- ee8a297: Breaking: Auth's delivery callbacks are required by the methods that use them (`sendOTP` by `emailOtp`, `sendMagicLink` by `magicLink`, `sendInvitation` by `organization`) and no longer scaffolded: the throwing `src/worker/plugins/auth.ts` template and its marker scan are gone, and a plugin's callbacks file is never generated. A missing delivery writes to the console under `SLOTFORM_DEV=1`; anywhere else the server refuses to start, naming each callback and its method. A runtime plugin reports what it lacks through `readiness()`, and the worker export carries the aggregate as `readiness()`; the start refusal reads "the server is not ready". `slotform deploy` reads that readiness from the built worker (`api.slots.builtWorkerReadiness`, which Cloudflare provides by building with `wrangler deploy --dry-run` and running the bundle locally) and refuses before deploying.
- e8dbdf6: Breaking: `slotform deploy --env <name>` deploys a named environment and `--yes` approves the plan without a terminal. A deploy step's `run(target)` receives the `DeployTarget`, and a deploy check is now `{ plugin, review(target) }`: `review` throws to refuse before any step runs or returns a `DeployPlan` to show (the unused `action` is gone). Cloudflare refuses an environment the root `wrangler.toml` does not declare; db reviews the seed against that environment's D1 and applies migrations and the seed there instead of refusing `--env`.
- c46c352: Auth reaches Cloudflare, React and Screens, Cloudflare reaches Vite and Screens, and Node reaches Vite and Screens through `slotsOf` references, and those packages (with Node's Query, which only `@slotform/node/client` and `/live` use) are optional peers: an app installs them only when it configures them. Screens keeps Query: its settle check reads Query's stream marker.
- 6bdf021: `@slotform/api` is an optional peer of expo and cloudflare. An Expo app without `api()` installs no server packages, generates no `.slotform/native.ts` and no `DestinationRoot`, and gets `src/lib/api.ts` only with `query()`. Cloudflare reads the API through one private `served` slot that is empty without `api()`.
- b3f33e8: A plugin contributes to another plugin's slots through `slotsOf<typeof owner>("owner")` without loading the owner's package, so React UI's tie to Screens, Vite's to API and the database's to Cloudflare, Node and Screens are optional peers: a React UI site installs no API, oRPC, Hono, Drizzle or CASL. The CLI reads the Slotform package closure from the manifests, `slotform link` maps the checkout's packages from its workspace and refuses a build older than its sources, and a scaffolded `check-types` is `tsc -b` for every layout. Cloudflare's local state directory is its `localState` slot.
- 0ab5fba: Expose client routing to deployment plugins. Cloudflare serves prerendered React routes as directory indexes instead of falling back to the homepage. Opt into the app's custom domain with `cloudflare({ customDomain: true })`.
- c6f37fd: `Env` comes from the config alone: the generated `wrangler.toml` always writes `[secrets] required` (empty when nothing is declared), so `wrangler types` never infers a type from whatever `.dev.vars` holds and `wrangler dev` loads only declared names. `SLOTFORM_DEV` in any `[vars]` or `[secrets] required` fails generate, and the root `.dev.vars` no longer carries it, since `slotform dev` passes it as `--var`.
- 9ba40f6: The generated `wrangler.toml` declares every env var the app declares under `[secrets] required`, at the top level and in each `[env.<name>]`, so `wrangler types` types them without `.dev.vars` and Wrangler refuses a deploy that lacks one. `slotform dev` passes `SLOTFORM_DEV` with `--var`, since wrangler then loads only declared names from `.dev.vars`; the screens fixture config carries no `secrets` table.

### Patch Changes

- e908963: `api()` owns a worker from the moment it is configured, answering no operation until the first route file; only a client of another app's server (`api({ server })`) owns none. `init --plugins cloudflare,api` and an app that adds `node` before any route now generate and type-check. Cloudflare's refusal of an empty target names the client case.
- 729f040: A Cloudflare app without `api()` generates: the worker's handlers are read only when the API configures a worker, and without one `wrangler.toml` serves the client's assets with no `main`, `wrangler dev` does not start, and a fixture serve is not offered. A target with neither a worker, a custom `main` nor a client refuses at generate.
- d26a279: A deploy to a wrangler environment that binds fewer stores than the top level is refused, naming them. A Worker whose database binding is not a D1 database says so as it starts. A Node build with nothing to run fails instead of writing nothing.
- f6c1ad0: Node dev watches `src` and the generated server modules only, so an install that touches `node_modules` no longer restarts the server. Cloudflare mirrors `.dev.vars` into `.slotform/dev.vars` and hands it to `wrangler dev` with `--env-file`: the generated `wrangler.toml` run by hand reads no dev value.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- edbfe5a: A Node app runs on PostgreSQL 16 or later: `db({ dialect: "postgres", urlVar: "DATABASE_URL" })`, with its own types from `@slotform/db/orm/postgres`, the auth tables from `@slotform/auth/schema/postgres`, one bounded pool per process, read-only transactions behind a query's `context.db`, every `slotform db` command, and the seeded server on a scratch database. The server checks the applied migrations at boot and never applies them: `slotform db apply` or `applyPostgresMigrations` does, as the role that owns the schema.
  
  Breaking: under `node()`, `db()` names its `dialect` (`db({ dialect: "sqlite", path })`), and `pg` is the app's own dependency. `scopesOf` is no longer exported from `@slotform/auth/schema/oauth`. A scope's `table` is `null` for the organization.
  
  The device limit and an organization's last owner are decided inside the write, on every database, so calls at once on several servers admit one. A held WebSocket reads its credentials again every 30 seconds and closes when access ended on another server. On Workers, a client that leaves a stream aborts the handler's `signal`.
- b478245: Two services of one name stop a Node server's start, and two `[[queues.consumers]]` entries for one queue stop generation.
- Updated dependencies [b2f1618]
- Updated dependencies [69b973f]
- Updated dependencies [cb9e289]
- Updated dependencies [2cdeada]
- Updated dependencies [6bdf021]
- Updated dependencies [1518066]
- Updated dependencies [59b3a32]
- Updated dependencies [be0da0b]
- Updated dependencies [e908963]
- Updated dependencies [15c87cf]
- Updated dependencies [39fdd72]
- Updated dependencies [0959b91]
- Updated dependencies [eb72214]
- Updated dependencies [ee8a297]
- Updated dependencies [38095d5]
- Updated dependencies [dd2fe18]
- Updated dependencies [69f3abe]
- Updated dependencies [93f123d]
- Updated dependencies [edbfe5a]
- Updated dependencies [183e9d8]
- Updated dependencies [b5ca1c8]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [e8dbdf6]
- Updated dependencies [fdc6c26]
- Updated dependencies [de1ec28]
- Updated dependencies [248824f]
- Updated dependencies [5710a2e]
- Updated dependencies [14b1e70]
- Updated dependencies [c44be9b]
- Updated dependencies [909560c]
- Updated dependencies [e221afb]
- Updated dependencies [83b79a9]
- Updated dependencies [c200cff]
- Updated dependencies [938d9ec]
- Updated dependencies [6b06a7b]
- Updated dependencies [e035abf]
- Updated dependencies [0fce386]
- Updated dependencies [3c2df99]
- Updated dependencies [ffd8de0]
- Updated dependencies [926b09d]
- Updated dependencies [74a89cd]
- Updated dependencies [b059958]
- Updated dependencies [3480868]
- Updated dependencies [9bc9aae]
- Updated dependencies [ce7b137]
- Updated dependencies [edbfe5a]
- Updated dependencies [4c84265]
- Updated dependencies [7b547a3]
- Updated dependencies [c9b1cf3]
- Updated dependencies [8ed1667]
- Updated dependencies [82eb91d]
- Updated dependencies [f34ef25]
- Updated dependencies [bfffcc2]
- Updated dependencies [d1aaa38]
- Updated dependencies [a09ad99]
- Updated dependencies [38fa36a]
- Updated dependencies [b59e318]
- Updated dependencies [b5ff39d]
- Updated dependencies [edbfe5a]
- Updated dependencies [b417231]
- Updated dependencies [edbfe5a]
- Updated dependencies [84b891e]
- Updated dependencies [7079a70]
- Updated dependencies [b3f33e8]
- Updated dependencies [0e05371]
- Updated dependencies [39728f2]
- Updated dependencies [c427935]
- Updated dependencies [e08f672]
- Updated dependencies [5040bdf]
- Updated dependencies [edbfe5a]
- Updated dependencies [0e05371]
- Updated dependencies [e9a25ec]
- Updated dependencies [d0a2ccb]
- Updated dependencies [bca8995]
- Updated dependencies [74f63dc]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [57266ce]
- Updated dependencies [3fe974a]
- Updated dependencies [56dd2e4]
- Updated dependencies [f423859]
- Updated dependencies [214fe47]
- Updated dependencies [df88506]
- Updated dependencies [caa0aa1]
- Updated dependencies [d3f906b]
- Updated dependencies [ad0fbba]
- Updated dependencies [8dcab5d]
- Updated dependencies [b59e318]
- Updated dependencies [742eacb]
- Updated dependencies [c427935]
- Updated dependencies [65defb7]
- Updated dependencies [17a6f46]
- Updated dependencies [26ca865]
- Updated dependencies [cfa0527]
- Updated dependencies [4f7845c]
- Updated dependencies [2eb22d8]
- Updated dependencies [927ab9b]
- Updated dependencies [0ab5fba]
- Updated dependencies [d24b21a]
- Updated dependencies [ba3e422]
- Updated dependencies [7c21ea8]
- Updated dependencies [c427935]
- Updated dependencies [edbfe5a]
- Updated dependencies [b478245]
- Updated dependencies [2ee3c47]
- Updated dependencies [cf7975e]
- Updated dependencies [e539d35]
  - @slotform/api@0.4.0
  - @slotform/cli@0.4.0
  - @slotform/screens@0.4.0
  - @slotform/vite@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/screens@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [bfef2b8]
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [c8e624f]
- Updated dependencies [cedbe2b]
  - @slotform/api@0.2.0
  - @slotform/vite@0.2.0
  - @slotform/screens@0.2.0
  - @slotform/cli@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/api@0.1.1
  - @slotform/screens@0.1.1
  - @slotform/vite@0.1.1
