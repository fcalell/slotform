# @slotform/db

## 0.5.0

### Minor Changes

- c24520b: Import `paginate`, `paginateWindow`, `ordersOf`, `sqlMembers` and their SQL options and column types from `@slotform/db/queries`. The API no longer requires Drizzle. Keep importing the cursor codec, result types and generic selection helpers from their existing API paths. Database configuration, migration files and wire formats are unchanged.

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
  - @slotform/node@0.5.0
  - @slotform/cloudflare@0.5.0

## 0.4.0

### Minor Changes

- b452fb2: A remote D1 apply holds a lock row in the deployed database, so a second operator or checkout is refused; it reads the database's own migration history before and after, refuses a history this checkout does not extend, reports what ran (and what ran before a failure) and resumes on a rerun. The deploy review lists the migrations pending against that history. `db create` reads the database id from `wrangler d1 list --json` and finds an existing database by name before creating one.
- bc29a6e: `Database<typeof schema>` from `@slotform/db/orm` types `context.db` on either dialect, for a policy or helper outside a handler.
- b5ca1c8: Breaking: The database's dialect follows the server: `cloudflare()` runs D1 and `node()` runs SQLite, so `db()` drops its `dialect` option and requires one of them. `databaseId` defaults to the placeholder a deploy refuses and `path` to `./data/app.sqlite`, so `slotform init --plugins cloudflare,db,api,auth` runs without a terminal. `slotform init` installs the dependencies its plugins add before it generates.
- 970a0c9: A SQLite database migrates through one runner (`slotform db apply`, the scratch database of `slotform screens`, the node server's boot): it takes the write lock before reading the applied history, refuses a history that is not a prefix of the migrations or an incomplete set, applies every pending migration in one transaction with foreign keys off and checked before commit, and is exported from `@slotform/db/migrations` with `inspectSqliteMigrations`. Previously a table rebuild cascaded deletes into child tables and two processes could replay the same migration. `slotform db status` reports applied and pending migrations. The seed never deletes unless `prune` is reviewed through `slotform db seed` (or the database is a scratch one); an empty table seed is left alone. `slotform db reset` works on sqlite, removes only the one database, and like a prune needs a terminal or `--approve <digest>`. Full-text indexes are recorded in `__slotform_fts`: a push refuses names taken by objects the app does not own, drops a removed index with its tokens, and verifies triggers and index integrity. `slotform db check` validates the journal, files and snapshots as a set and reviews drops in every migration. Removing the plugin no longer deletes `src/schema/` or the migrations.
- 2cdeada: Breaking: a declined command fails. Answering no to `slotform deploy`, `add`, `remove`, `db push`, `db generate`, `db reset`, `db seed` or an Expo command prints "Declined: nothing was done." and exits 1, where some exited 0. For plugin authors, `approvePlan` returns nothing and ends the command itself on a no: drop the check of its result.
- e8dbdf6: Breaking: `slotform deploy --env <name>` deploys a named environment and `--yes` approves the plan without a terminal. A deploy step's `run(target)` receives the `DeployTarget`, and a deploy check is now `{ plugin, review(target) }`: `review` throws to refuse before any step runs or returns a `DeployPlan` to show (the unused `action` is gone). Cloudflare refuses an environment the root `wrangler.toml` does not declare; db reviews the seed against that environment's D1 and applies migrations and the seed there instead of refusing `--env`.
- edbfe5a: A Node app runs on PostgreSQL 16 or later: `db({ dialect: "postgres", urlVar: "DATABASE_URL" })`, with its own types from `@slotform/db/orm/postgres`, the auth tables from `@slotform/auth/schema/postgres`, one bounded pool per process, read-only transactions behind a query's `context.db`, every `slotform db` command, and the seeded server on a scratch database. The server checks the applied migrations at boot and never applies them: `slotform db apply` or `applyPostgresMigrations` does, as the role that owns the schema.
  
  Breaking: under `node()`, `db()` names its `dialect` (`db({ dialect: "sqlite", path })`), and `pg` is the app's own dependency. `scopesOf` is no longer exported from `@slotform/auth/schema/oauth`. A scope's `table` is `null` for the organization.
  
  The device limit and an organization's last owner are decided inside the write, on every database, so calls at once on several servers admit one. A held WebSocket reads its credentials again every 30 seconds and closes when access ended on another server. On Workers, a client that leaves a stream aborts the handler's `signal`.
- b3f33e8: A plugin contributes to another plugin's slots through `slotsOf<typeof owner>("owner")` without loading the owner's package, so React UI's tie to Screens, Vite's to API and the database's to Cloudflare, Node and Screens are optional peers: a React UI site installs no API, oRPC, Hono, Drizzle or CASL. The CLI reads the Slotform package closure from the manifests, `slotform link` maps the checkout's packages from its workspace and refuses a build older than its sources, and a scaffolded `check-types` is `tsc -b` for every layout. Cloudflare's local state directory is its `localState` slot.
- 0e05371: A query's handler gets a database it cannot write with: `insert`, `update`, `delete`, `run` and `transaction` throw. A runtime plugin gives its own read-only part of the context through `reading`.
- f5f31d6: On the node target the db plugin adds the `db` service (`sqliteClients` from `@slotform/db/runtime/sqlite`): it starts before the app's services and, when the server stops, optimizes and closes every SQLite connection the process opened, after those services have released. `@slotform/db/sqlite` exports `closeClients()`; a process that exits without a server stop still closes them on exit.
- 927ab9b: Breaking: SQLite is Node's own (`node:sqlite`), in the server and in every `slotform db` command, on D1 too. Remove `better-sqlite3` and `@types/better-sqlite3` from the app, and `better-sqlite3` from `allowBuilds`. Values, transactions and the `code` of an error (`SQLITE_CONSTRAINT_UNIQUE`) are the same. An integer past 2^53 now throws when it is read as a number, where it was rounded before. `context.db` is typed as Drizzle's `BaseSQLiteDatabase` instead of `BetterSQLite3Database`.
- e2eb56f: A d1 deploy refuses pending migrations that together add a shape and drop another (`DB_UNSAFE_ROLLOUT`): the worker now live serves while they apply and may still use what they drop. Deploy the addition first and the drop in a later deploy.

### Patch Changes

- 6bdf021: `slotform add` and `slotform remove` write `slotform.config.ts` formatted, imports sorted into one block. A scaffold may `amend` the app's existing copy: adding auth to an app with a schema adds `export * from "@slotform/auth/schema"` to `src/schema/index.ts`. A change creates every scaffold the added plugins newly contribute, integration scaffolds included. A prompt's `confirm` takes a default. `slotform add auth` in an app with `expo()` asks whether the phone signs in (yes without a terminal). Expo's `nativeModules` slot installs the modules a plugin needs at the installed SDK's versions and lists their config plugins; auth with `expo: true` names the ones `@better-auth/expo` imports. `slotform unlink` leaves no empty `.slotform/`.
- b7a0e56: A database client is held per target and schema: another schema on the same SQLite file or D1 binding gets its own client over the shared connection, and a connection whose pragmas fail is closed.
- 8e696c9: The local D1 reset and seed reach the binding through wrangler's `getPlatformProxy` instead of the `wrangler d1 execute` CLI: each applies as one batch with foreign keys deferred, and each reads the D1 again first and refuses, changing nothing, when it changed since the review.
- c427935: Queries on SQLite and D1 reject writes through Drizzle's common table expressions, including writes that return rows. SQLite still accepts raw reads. D1 queries require read builders and can batch only reads from their own client.
- 48a0677: `slotform db generate` and `push` no longer rewrite drizzle-kit's SQL. The change is derived in stages: a table copy carries only the columns the table already has, a new column is added plain and its key, `NOT NULL` without a default and new constraints apply in one final copy (skipping an earlier copy of the same table), and a copied table's expression indexes are created after the copy, as written. A copied full-text content table gets its triggers and a rebuild only when the index already exists. A push compares expression indexes and check constraints with what the database stores, so an unchanged schema no longer recreates them, and a full-text index's view no longer collides with its own name or counts as a dropped view.
- d26a279: A deploy to a wrangler environment that binds fewer stores than the top level is refused, naming them. A Worker whose database binding is not a D1 database says so as it starts. A Node build with nothing to run fails instead of writing nothing.
- 14b1e70: `slotform dev` generates again when an operation, a service, a web route or a phone route is added or removed, and applies a saved schema to the local database: no watcher on a folder had attached. A `WatcherSpec` is a `name`, a `path` from the app's root, which may not exist yet, and an optional `onEdit`; `paths`, `ignore`, `debounce` and `handler` are gone. A web route file added while the dev server runs is served without a restart.
- 6b06a7b: Breaking: EAS builds and updates read their profiles from `eas.json`, `extends` included, every time they run, and always name the one they act on: `slotform expo build --profile <name>` and `slotform expo update --profile <name>` (the update goes to that profile's `channel` and `environment`). `expo({ easProfiles, updateChannel })` are removed, and the scaffolded profiles declare their channel and environment.
  
  `slotform expo update` and `slotform expo prebuild --clean` (when a native directory exists) print their plan and run once it is approved: in a terminal by answering, without one with `--approve <digest>` of that exact plan. The update's plan names the project, profile, channel, environment, platform, runtime version and message from `eas.json` and `expo config`.
  
  `@slotform/cli` exports `approvePlan` and `APPROVE_FLAG`, the reviewed-plan approval `@slotform/db`'s destructive commands use; their refusals' codes are now `PLAN_CHANGED` and `PLAN_UNATTENDED`.
- e035abf: `slotform screens serve --entry` runs a PostgreSQL app whose entry starts its own database: with no server named in the environment, none is asked for.
- 0fce386: `add` splices a configured plugin's new options into the source of its options object, so Biome leaves no blank line between a multi-line property and the next. db's D1 question joins `cloudflare`, so adding Cloudflare to a SQLite app asks for the D1 id. Vite writes `.slotform/vite-env.d.ts` (Vite's client types), which the web app project includes, so an app with `vite` alone type-checks. Node dev also restarts on edits to the workspace packages the app depends on, outside their `node_modules`.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- 74f63dc: Listing a server's operations at an address it does not answer says which addresses it does, and a build with no migrations says to run `slotform db generate`.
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
- Updated dependencies [e17d58c]
- Updated dependencies [ee8a297]
- Updated dependencies [38095d5]
- Updated dependencies [dd2fe18]
- Updated dependencies [db1c7c2]
- Updated dependencies [1b0db6f]
- Updated dependencies [69f3abe]
- Updated dependencies [93f123d]
- Updated dependencies [729f040]
- Updated dependencies [edbfe5a]
- Updated dependencies [183e9d8]
- Updated dependencies [b5ca1c8]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [d26a279]
- Updated dependencies [e8dbdf6]
- Updated dependencies [fdc6c26]
- Updated dependencies [de1ec28]
- Updated dependencies [f6c1ad0]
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
- Updated dependencies [c46c352]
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
- Updated dependencies [ac95d78]
- Updated dependencies [b5ff39d]
- Updated dependencies [edbfe5a]
- Updated dependencies [c427935]
- Updated dependencies [c6e0a65]
- Updated dependencies [42e75c3]
- Updated dependencies [b417231]
- Updated dependencies [b478245]
- Updated dependencies [edbfe5a]
- Updated dependencies [b4b8846]
- Updated dependencies [7079a70]
- Updated dependencies [6bdf021]
- Updated dependencies [b3f33e8]
- Updated dependencies [0e05371]
- Updated dependencies [39728f2]
- Updated dependencies [c427935]
- Updated dependencies [e08f672]
- Updated dependencies [5040bdf]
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
- Updated dependencies [c427935]
- Updated dependencies [2eb22d8]
- Updated dependencies [c427935]
- Updated dependencies [927ab9b]
- Updated dependencies [fab0bfe]
- Updated dependencies [0ab5fba]
- Updated dependencies [d24b21a]
- Updated dependencies [ba3e422]
- Updated dependencies [7c21ea8]
- Updated dependencies [c427935]
- Updated dependencies [edbfe5a]
- Updated dependencies [b478245]
- Updated dependencies [2ee3c47]
- Updated dependencies [cf7975e]
- Updated dependencies [c6f37fd]
- Updated dependencies [9ba40f6]
- Updated dependencies [e539d35]
- Updated dependencies [0932f4b]
  - @slotform/api@0.4.0
  - @slotform/cli@0.4.0
  - @slotform/screens@0.4.0
  - @slotform/cloudflare@0.4.0
  - @slotform/node@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/screens@0.3.0
  - @slotform/node@0.3.0
  - @slotform/cloudflare@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0

## 0.2.0

### Minor Changes

- e0e62c3: The source entry (`node .slotform/server.ts`) runs the same boot tasks as the bundle before services start, outside dev, so a source-run server applies its committed migrations at start. The slot `node.slots.bundleEntries` is `node.slots.bootEntries` (type `BootEntry`); a boot task names a file it reads by its copy's `to` through `copied(to)`.

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [bfef2b8]
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [c8e624f]
- Updated dependencies [cedbe2b]
  - @slotform/api@0.2.0
  - @slotform/screens@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/node@0.2.0
  - @slotform/cloudflare@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/api@0.1.1
  - @slotform/cloudflare@0.1.1
  - @slotform/node@0.1.1
  - @slotform/screens@0.1.1
