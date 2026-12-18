# Engineering review

**Scope:** remove recurring work from consumers, avoid inconsistent generated projects and close gaps in setup and delivery. The cases below are investigation targets, not a list of approved code changes. Recheck the cited locations against the current tree. The [framework requirements](../../roadmaps/redesign.md) supersede earlier API proposals.

## Acceptance examples

A new project starts on an empty database. A screen can use its query without a cast or a cache-library import. A generated client uses the configured target. Noninteractive commands cannot surprise the operator with destructive work. Verify packaged, linked and generated consumers separately.

## Public surface

Each item adds, renames or moves a public name, which a consumer's import follows, or changes a stored shape.

- Name clashes: `accepts` (`ui-core/src/file.ts` and `drag.ts`), `STATES` (`controls.ts` and `roster/shared.ts`), `Band` (`drag.ts` and `roster/section.ts`), `Held` (read and form) and `Fielded` each name two things. One of each pair is renamed.
- The motion knobs: `tuned`, `tune` and `subscribeMotion` live in `@slotform/ui-core/paint` and move to a `motion` module.
- Density pins: the pin names `touch` and `desktop` are literals in react-ui `src/ui/lib/media.ts`; they read ui-core's `DENSITIES` instead.
- `isDevMode` is written in `plugins/api/src/worker/index.ts` and exported from `plugins/auth/src/worker/listener.ts`, and `tooManyRequests` lives in auth's `worker/oauth.ts`; `@slotform/api` exports both.
- The drawn row types (`WithReads`, `Row`, `RowItem`) move from react-ui `components/section` to a row types module; the section subpath re-exports them or consumers import from the new place.
- react-ui's `lib/read.tsx`, `lib/more.tsx` and `lib/not-found.tsx` import components; `FrameBody`, `StateLine`, `OptionsLine`, `FrameLine`, `MoreRow` and `NotFound` move into component folders, which moves the public `./lib/not-found` and about 19 importers.
- See [consumer gaps](#ui-gaps) for the application workarounds and the design boundary they expose.
- Smaller renames and exports: a typed derived code length; `runs` `filled` renamed `hasText`; `AnyCall` exported from `ui-core/form` (check the web `gate/index.tsx` against the core type); a per-component `props.ts` leaf; `ToastOptions<A>` generic over the act.
- ui-core organisation: wash-place tokens; a `words.ts` subpath; scope ids passed by context.
- The drive plan's scroll step becomes `{ scroll: { to, in? } }` (`plugins/screens/src/node/drive.ts`, today `scroll: number`); it changes a stored shape, so saved plans change.
- `signUp: "first"` lets an account in while the user count is 0 (`plugins/auth/src/worker/sign-up-policy.ts`), so two first sign-ups can race; a sentinel row closes it and changes the stored shape.

## Across packages

These proposals need review in each affected package and its consumers.

- Auth's wire names: `AUTH_PREFIX` is restated in `plugins/expo/src/worker/version-gate.ts` and `plugins/node/src/server/ws-guard.ts`, `SESSION_ENDED_CHANNEL` in `ws-guard.ts`, and the session path (`SESSION_PATH`) in `plugins/screens/src/ui/answer.ts`; the `auth` plugin owns each. They move to `@slotform/api/wire` or are read from the `auth` plugin, and `RATE_LIMITER_RPC` (`plugins/api/src/worker/guards.ts`, the literal in `plugins/cloudflare/src/index.ts`) joins them.
- Dependency ranges: plugins write their consumers' ranges as literals (node `esbuild`; expo `@types/react`, `babel-plugin-react-compiler`). A cli helper reads them from the plugin's own manifest, or `release:check` asserts they match.
- `SLOTFORM_PACKAGES` (`packages/cli/src/lib/slotform-packages.ts`) lists each package's dependencies by hand; the build generates it from the manifests.
- Template names: the init templates name plugins by literal (`packages/cli/src/templates/tsconfig.ts`, `package-json.ts`: `vite`, `expo`, `api`, `db`, `node`, `cloudflare`, `react`); a slot contributed by api, db, expo and react replaces each test.
- The expo `lib-api.ts` template writes `http://localhost:8787` and `/rpc` (`plugins/expo/templates/lib-api.ts`); the prefix comes from `api.slots` and the port from the `cloudflare` plugin.
- Barrels: `generateRouteBarrel` (`plugins/api/src/node/barrel.ts`) and `generateServiceBarrel` (`plugins/node/src/node/barrel.ts`) become one cli `directoryBarrel`. The node services watcher (`plugins/node/src/index.ts`, `devWatchers`) writes the barrel itself and leaves `servicesModule` stale; a cli `WatcherSpec` regenerate step does both.
- `WatcherSpec`'s handler `type` (`"add" | "unlink" | "change"`, `packages/cli/src/specs.ts`) is read by five plugins; reshaping it changes each.
- Middleware phases: `before-routes` and `after-context` (`packages/cli/src/ast/specs.ts`, `plugins/api/src/node/codegen.ts`) collapse in cli `MiddlewareSpec`.
- The `a.source.localeCompare(b.source)` comparator is written in react, api, expo and vite (`src/index.ts` of each); it becomes one `bySource` in `cli/ast`.
- vite's `resolveAliases` slot has only screens as a reader and no contributor: it goes with those readers or gains its first contributor.
- Plugin command handlers read their positional argument from `process.argv[4]` (`plugins/screens/src/index.ts`); the cli command router hands them positionals through `ctx`.
- A destructive command's confirm rule: `remove` takes `--yes` without a terminal, while `slotform db reset` and `deploy` confirm only on a TTY and run unasked without one. One rule covers all three.
- A plan-only deploy check: the `db` plugin contributes a `cliSlots.deployChecks` entry whose `action` does nothing, only to list migrations; the slot gains a plan-only kind.
- The screens OTP: `slotform screens serve`'s fixture code is served inside auth's `generateOTP` wiring (`plugins/auth/src/worker/index.ts`); a runtime seam that screens owns replaces it.
- The node target's background work, each changing the `node` plugin and the packages named:
  - Dev push before boot: under `slotform dev` db pushes the schema in `cliSlots.devReadySetup`, after the node server listens, so a service's first write on a fresh database finds no tables; a SQLite push before the dev processes start needs a pre-process step in the cli's dev procedure (cli, db; the `node` plugin unchanged).
  - Services under `slotform screens serve`: the serve target starts the consumer's services (`plugins/node/src/index.ts`), so a service that writes (a poller) changes the scratch database during a run; leaving them out needs a rule for which services a run needs (screens).
  - Cron on node: the `node` plugin refuses `src/worker/scheduled.ts`; honouring it needs a scheduler in the server that reads the cron schedules (api).
  - Typed env on node: `env` is `unknown` there (no target names `api.slots.envType`), so a service narrows `jobContext().env` by hand; node naming an env type from `api.slots.env` changes the generated `createWorker` call (api).
  - A job context per further listener: `jobContext()` is built with the main listener's env, so work for a further listener's origin (its auth instance) has no context; a `jobContext(listener)` form adds a parameter to the service context (api's listener contract).
- The screens workbench's shared facts: the frame type shared by node and screens, the DOM marker names and type floor constants homed in ui-core, and the story-scoped watch and capture state across Storybook hooks.
- react-ui's Biome rules: a `biome-manifest.json` in react-ui so lint names the package.
- The base64 encoder is written in `packages/ui-core/src/form.ts` and `plugins/api/src/lib/cursor.ts`; one helper serves both.
- Config reload: `slotform dev` reloads the config in its own process (`loadConfig(..., { reload: true })`, `packages/cli/src/commands/dev.ts`), which leaks each evaluation; the config is evaluated in a restartable child.
- Payload shapes with two defensible forms: node `payload.workerFile` beside `hasWorker` (`plugins/node/src/types.ts`; one worker module field replaces both), cloudflare `payload.serve` (its `main` override and `clientDir` in `src/node/codegen.ts`), auth `createTenancy`'s `pin` (a predicate inside the shared organization resolver, `worker/tenancy.ts`), and db's `assertSqliteDriver` before `runDrizzleKit` (folding it in moves where `pushSchemaLocal` fails, `node/push.ts`).
- `plugins/query/src/read.ts`'s window read compiles only without its explicit type argument, while the same line compiled inside `@slotform/api`; why is not known.
- A first run on a cold Vite cache fails in the roster run: Vite finds `@tanstack/react-query` late (it is reached only through `@slotform/query/tanstack-query`, which `optimizeExclude` holds) and reloads mid-run. The vite plugin has no include slot; query contributing the dependency to one fixes it.

## Not verified on a device or browser

- `eas build` under TypeScript 7.
- The press retry's trusted-event check in Chrome: no showcase screen draws a control under a fixed bar.
- Production D1's SQLite version for `nulls last` from an index.

## UI gaps

**Proposed resolutions, not package changes.** Compare these paths against the [component treatments](components.md) and [submission model](data-review.md#one-submission-and-one-recovery-path). Keep the [packaged consumer check](../../roadmaps/consumer-migration.md) separate.

| Earlier question | Source disposition and condition for closing |
| --- | --- |
| Who types the control and labels the field? | The derived field still casts by control (`plugins/react-ui/src/ui/components/form/derive.tsx:107`). Bind the validated value, issue and change together by control kind. The standalone slider draws its own label. The owned path takes a different branch (`plugins/react-ui/src/ui/components/slider/index.tsx:32`). A duplicated label in a generated slider is not established by the current cases. Require one visible label and one accessible name in both hosts. |
| Who supplies choices? | Sprints maps whole answers back to themselves for options and groups (`apps/showcase/src/app/routes/_app/sprints.tsx:30`, line 37). Let the target accept the typed collection directly. Releases repeats the worker enum and casts the selected value (`apps/showcase/src/worker/routes/releases.ts:5`, `apps/showcase/src/app/routes/_app/releases.tsx:17`, line 82). Derive legal values and type from the operation. Let the app supply meaningful labels and explanations. |
| Is the result empty, failed or not built? | Logs constructs an indefinitely fresh empty answer (`apps/showcase/src/app/routes/_app/logs.tsx:10`). Use explicit local content or the real read. Do not add a fake read helper. In Keys, give the preview its own loading, refusal, empty and complete presentations instead of making the app inspect renderer failures (`apps/showcase/src/app/routes/_app/keys.tsx:38`). |
| Who knows list membership? | Usage indexes a fixed set of readings and substitutes zero (`apps/showcase/src/app/routes/_app/usage.tsx:39`, line 62). Project the actual collection. Do not infer series from the first period alone. In Settings, replace a hand-written cache patch (`apps/showcase/src/app/routes/_app/settings.tsx:49`) with a refresh from the committed change. Keep scope and authority attached. |
| Do we need another table engine? | Keep existing virtualization. The [missing behaviors](visual-collections.md#table) concern authorized membership, focus and movement between views. An additional table state store would duplicate the owner without resolving those facts. Re-evaluate only with a demonstrated capability gap. |
| Which host work remains? | Preserve the behavior of touch menus, slider fill, conditional meter, refusal text, file drop, cut-text access, adaptive layers and grouped fields. Do not encode a permanent exception for specific library versions. Check installed primitive support when designing the implementation. A custom treatment still owes the same keyboard, touch and accessibility evidence. |
| How can the owner judge it? | Use [state and host evidence](visual-coverage.md#what-counts-as-evidence) with the actual operation and before/after state. No additional review product or automatic aesthetic verdict. Exercise playback and composed hosts, not just the presence of files. Verify Expo and the phone guides on a separately packaged consumer before moving Trackvault. |
