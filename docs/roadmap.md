# Roadmap

Unbuilt work, one item each; an item moves into the built docs when it lands.

## Public surface

Each item adds, renames or moves a public name, which a consumer's import follows, or changes a stored shape.

- Name clashes: `accepts` (`ui-core/src/file.ts` and `drag.ts`), `STATES` (`controls.ts` and `roster/shared.ts`), `Band` (`drag.ts` and `roster/section.ts`), `Held` (read and form) and `Fielded` each name two things. One of each pair is renamed.
- The motion knobs: `tuned`, `tune` and `subscribeMotion` live in `@slotform/ui-core/paint` and move to a `motion` module; `release()` in `follow.ts` reads `tuned.fling` and `tuned.reach` and takes them as arguments instead.
- Density pins: the pin names `room`, `touch` and `desktop` are literals in react-ui `src/ui/lib/media.ts` beside `ROOM_SCOPE` in the public `./density`; they become one exported set.
- `isDevMode` is written in `plugins/api/src/worker/index.ts` and exported from `plugins/auth/src/worker/listener.ts`, and `tooManyRequests` lives in auth's `worker/oauth.ts`; `@slotform/api` exports both.
- The drawn row types (`WithReads`, `Row`, `RowItem`) move from react-ui `components/section` to a row types module; the section subpath re-exports them or consumers import from the new place.
- react-ui's `lib/read.tsx`, `lib/more.tsx` and `lib/not-found.tsx` import components; `FrameBody`, `StateLine`, `OptionsLine`, `FrameLine`, `MoreRow` and `NotFound` move into component folders, which moves the public `./lib/not-found` and about 19 importers.
- Typing gaps the apps cast around, each a Slotform shortfall the app reports and does not patch:
  - a Read passed straight to a Picker's `options` and a Section's `groups` (`apps/showcase` `sprints.tsx`, `owners.at((all) => all)`);
  - a Toolbar filter's `onChange` typed by its `options` values (`releases.tsx`, `next as Stage | null`);
- Components the apps build by hand:
  - a Stats that takes a read of items and draws one cell per item (`usage.tsx`, `meters.at((all) => all[at])`);
  - a form `after` block that says "nothing to send" for a failed or empty read (`keys.tsx`, `useSelections` and `useDrawsFailure` by hand);
  - a named constant read for a page whose data is not built (`settings.tsx`, `logs.tsx`, `Promise.resolve([])`);
  - an act that writes its answer into the list read it belongs to (`members.tsx`, `settings.tsx`, `skipAutoInvalidation` and `setQueryData`);
  - an options list derived from a procedure's input schema, so the worker's enum reaches the client (`releases.tsx`, the hand-kept `STAGES`).
- Smaller renames and exports: a typed derived code length; `runs` `filled` renamed `hasText`; `AnyCall` exported from `ui-core/form` (both plugins' `gate/index.tsx` define it); a per-component `props.ts` leaf; `ToastOptions<A>` generic over the act.
- ui-core organisation: wash-place tokens; a `words.ts` subpath; scope ids passed by context.
- The drive plan's scroll step becomes `{ scroll: { to, in? } }` (`plugins/screens/src/node/drive.ts`, today `scroll: number`); it changes a stored shape, so saved plans change.
- `signUp: "first"` lets an account in while the user count is 0 (`plugins/auth/src/worker/sign-up-policy.ts`), so two first sign-ups can race; a sentinel row closes it and changes the stored shape.

## Across packages

Each item crosses a package boundary, so it changes two or more packages in one commit.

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

## Decided, to build

Each item is decided and waits to be built. One that adds a part or crosses packages is designed first, then built.

- Consumer migration: the two consumer apps move onto Slotform in one pass each, in their own repos, by the [procedure](procedures/consumer-migration.md).

## Not verified on a device or browser

- `eas build` under TypeScript 7.
- The press retry's trusted-event check in Chrome: no showcase screen draws a control under a fixed bar.
- Production D1's SQLite version for `nulls last` from an index.

## The UI rebuild

The UI is cut back to what a consumer uses and rebuilt on that. The baseline is the tag `pre-cut`.

1. The viewer: a Storybook of one story per example and state, and one command that shoots one component in one state (`--component`, `--example`, `--state`, `--mode`, `--width`, `--shots`).
2. The census: per roster component, its lines, public props, the props a consumer uses, call sites per consumer, branches keyed to one caller, facts written twice, and jobs a library already does.
3. The roster sitting: each component kept, simplified, rebuilt or cut, with a size target; each decision page reconfirmed or deleted; the rule pages under `packages/ui-core/guide/` judged as usage guides.
4. What the passes left open. Every in-scope component has had its repeated facts given one home, its unused props and exports removed, and a hover hint written on each public prop; Table, Picker and the form field were rebuilt.
   - The three consumers (stead, martechthings, trackvault) are not yet moved: every rename and removal is in [consumer migration](procedures/consumer-migration.md). No changeset records the breaking changes, and `pnpm release:check` has not run on them.
   - The derived form narrows each field's value with a cast, ten in `form/derive.tsx`: the form model holds every field's value as one untyped union. A field model keyed by control kind in `ui-core` removes them.
   - A field's `own` layout (the control draws its own label) is only right for a control placed alone; only Slider states it. Inside a form row the label would draw twice.
   - Table's grid is hand-written. TanStack Table is worth taking when Table gains resizable or reorderable columns, grouping or filtering: it holds sort, visibility and selection state and none of the drawing.
   - Class sets stay in `ui-core`, one roster file per part: `native-ui` shared 287 of the web's 434 names through uniwind and will again.
   - Ten hand-written jobs stay because Base UI 1.9 cannot do them: Menu's touch menu (`Menu.Popup` needs a positioner), Toast's swipe (fixed threshold, no fling), Slider's fill, Stats' meter (its role is conditional), Input's refusal line, the file drop, Shell's column preview, the cut-text tooltip's trigger, one part for sheet-or-popover, and the form group as a fieldset (it cannot subgrid the form's columns). Each is checked again on a Base UI upgrade.
5. The look pass: the owner looks at each component in the viewer and at the consumer screens beside the anchor.
   - The sidebar (Shell's flat list and its rail of groups) is redesigned as a whole.
   - Decided and not yet built: the touch sheet becomes Base UI's Drawer behind the one `SheetLayer`, with its swipe in place of the pull by the head; Toast takes Base UI's swipe; a sheet returns focus through `finalFocus`; the picker's touch list is Combobox drawn inline; the one-time-code input is OTPField; Row's progress takes `Progress.Root`; Gallery's full view catches its arrow keys without an ignore directive; Input's box no longer forwards a press to its field.
6. Canvas, Thread (with Message and MessageInput) and the player family (Dock, Waveform, `player.ts`) are parked: 7,492 lines for 10 consumer call sites. They get no examples and no rebuild, and are judged again once the rest is right.
7. `native-ui` and the phone app are rebuilt from the web model after step 4. Until then trackvault stays on the published 0.2.0, and the phone guides under `plugins/expo/guide/` still describe it.
8. A design critique returns as a skill run on demand.
