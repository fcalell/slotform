# @slotform/screens

## 0.5.0

### Patch Changes

- c24520b: Use `screens({ stories: false })` to serve and drive the live app without generating stories or installing Storybook, Vitest or MSW. The default still includes stories.
  
  Query no longer installs the Slotform React and Vite plugins. Plain WebSocket clients no longer need UI Core. Setup includes UI Core for live reads when both Query and WS are configured.
  
  Adding or removing a plugin now compares the dependencies selected by each configuration, retaining dependencies imported by the app.
- e60124c: `screens serve` asks only the server to stop, so that it can end its own programs first, and waits up to 20 seconds before it kills what is left.
- Updated dependencies [c24520b]
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
  - @slotform/api@0.5.0
  - @slotform/cli@0.5.0
  - @slotform/query@0.5.0
  - @slotform/vite@0.5.0
  - @slotform/react@0.5.0

## 0.4.0

### Minor Changes

- be0da0b: Breaking: The app's client is `api`, from `createApi<AppRouter>(config)`: `api.x.y.query(input)` is a `Query` paged by the operation's declaration, `api.x.y.mutation()` a `Mutation`, `useQuery(query)` the state `{ data, status, error, refreshing }`, `useMutation(mutation)` the send, `useRefresh()` an explicit refresh. `Read`, `useRead`, `createApiQueryUtils`, `ProcedureCall` and the re-exported TanStack hooks are gone. The generated schema carries each operation's `reads`, `writes` and new query `lifetime` (`"observed"` answers are never preloaded, kept after their last observer or drawn stale); the `x-slotform-reads`/`x-slotform-writes` headers and `skipAutoInvalidation` are removed. Every send carries a submission id of its own. A mutation that may have applied refreshes what its writes meet within its scope id.
- 15c87cf: A query declared `stream: true` streams: its handler is an `async function*` that yields chunks and reads `signal`, each chunk projected by the policy and validated against `.output()`. The client's call resolves once the server opened the stream (every check before the handler passed) with an iterator of chunks, and `api.x.y.query(input, { onDone })` is a `StreamRead` of the chunks so far for a `Thread`'s `reply`. A stream is client-only: one exposed to MCP, paged or with a `lifetime` is a type error and a generation diagnostic. A direct `worker.call` and `slotform api call` collect the chunks into one result. Descriptors carry `stream`. A screens fixture for a stream returns its chunks, as an array or an async iterable. `streamRead` accepts `skipToken` and `meta`.
- eb72214: The story runner hands each play `loaded.host` (`@slotform/screens/host`): Chromium's accessibility tree, real key presses and the viewport's width; `--width` also takes the tablet breakpoint.
- 93f123d: Breaking: Generated `SCHEMA` now carries client metadata and query inputs only. It omits mutation inputs, outputs, decisions, summaries, repeatability, selection links and exposure. Use discovery or a trusted worker adapter for full descriptors. Clients still accept full descriptors and send the same contract revision. Regenerate the server before client-only apps.
- 5ca4bf0: Init and add resolve required peers before loading plugins. Apps no longer need to install Better Auth, CASL, oRPC or entities for Slotform. Use `hashDeviceKey` from `@slotform/auth/runtime` for device key lookups. Screens uses the API plugin's transport when previewing operations.
- c200cff: `slotform screens drive` runs its plan once, in one tab, from the plan's `width` and `mode`; a `{ "resize": <px> }` step changes the size of the same page, so an open interaction is shot through contraction and expansion and a write is never replayed at another size. A plan that names `each` is refused with the migration, and a shot name taken twice at one width fails the plan before it runs.
- 938d9ec: `slotform screens drive` takes `zoom`, `text` and `pointer` steps: the same page at 100 to 400 percent zoom or text size, and with touch or mouse input at any width.
- b59e318: Breaking: the components are new. Each one is imported by its own path, `@slotform/react-ui/components/<name>`: accordion, avatar, button, canvas, check, columns, composer, confirm, copy, days, dialog, diff, digits, embed, field, files, filters, form, grid, icon, loading, look, menu, notices, order, pane, pick, progress, prose, qr, row, sandbox, screen, search, segments, setting, shell, slider, stacked, stages, stats, stepper, stone, switch, table, tag, talk-panel, text-link, thread, tip, trace, tree, wave, week and writer. The earlier components are gone, with what only they used: the `roster`, `derive` and `emit` paths of `@slotform/ui-core` among them.
  
  Breaking: the theme has only an accent and a mode, `reactUi({ theme: { accent: 42, mode: "dark" } })`, both optional. `size`, `radius`, `edges`, `elevation`, `loading`, `hue` and `fonts` are gone, as are `data-density` and the class names of the earlier tokens. `words` takes the words the new components use.
  
  Breaking: `react({ logo })` is gone. A screen's preview global of `@slotform/screens` sets classes only.
  
  Breaking: a control that saves at once shows what was chosen while the promise of its `onChange`, `onPick`, `onSave`, `onRename` or `onChoose` is open, goes back when it fails and says so in a notice: every choice, the days, the lists of texts, the texts, the name of a pane, the theme and the accent do now as the switch does. `useHeld` of `@slotform/react-ui/lib/act` does it for a control of the app, in place of `useHeldDraft`.
- edbfe5a: A Node app runs on PostgreSQL 16 or later: `db({ dialect: "postgres", urlVar: "DATABASE_URL" })`, with its own types from `@slotform/db/orm/postgres`, the auth tables from `@slotform/auth/schema/postgres`, one bounded pool per process, read-only transactions behind a query's `context.db`, every `slotform db` command, and the seeded server on a scratch database. The server checks the applied migrations at boot and never applies them: `slotform db apply` or `applyPostgresMigrations` does, as the role that owns the schema.
  
  Breaking: under `node()`, `db()` names its `dialect` (`db({ dialect: "sqlite", path })`), and `pg` is the app's own dependency. `scopesOf` is no longer exported from `@slotform/auth/schema/oauth`. A scope's `table` is `null` for the organization.
  
  The device limit and an organization's last owner are decided inside the write, on every database, so calls at once on several servers admit one. A held WebSocket reads its credentials again every 30 seconds and closes when access ended on another server. On Workers, a client that leaves a stream aborts the handler's `signal`.
- 56dd2e4: A screen story can carry a play: the app's `src/app/plays.ts` default-exports `definePlays({ [routeId]: { [state]: play } })` (`@slotform/screens/plays`), and `slotform screens test` runs each on its screen's story in the app's own router, handed the canvas and the runner's `host`, before the screen's checks and shots. The plays file joins every screen story's import graph.
- caa0aa1: `shoot` only looks: `--open` is gone, and an interaction is a `drive` plan. A socket message counts as a write and stops the remaining sizes. A run never writes over a shot already on disk. Typed text and fetched values print as `[redacted]`, and writes are named by origin and path without their query.
- d3f906b: Breaking: `screens shoot` and `screens drive` refuse, before opening a browser, a `--url` or `--sign-in` whose host is not this machine's loopback (`localhost`, `*.localhost`, `127.0.0.0/8`, `[::1]`). An origin elsewhere is named with `--reach <origin>[,<origin>]`.
- 742eacb: Breaking: `@slotform/screens` no longer requires `api` or `query`; both are optional peers. A static app previews and tests its routes in the data state with neither installed. With `api`, the workbench answers procedures in all five states as before; with `query`, it waits on the screen's reads. Each reaches the preview through the new `previewParts` slot, whose modules default-export a `PreviewPartFactory` from `@slotform/screens/part`. Story state helpers (`emptyOf`, `holdRead`, `noteUnanswered`) are in `@slotform/screens/answers`.
- 65defb7: `slotform screens serve --script <path>` makes the served page run one script before the app, built or with `--watch`. An app that runs inside a desktop program can stand in for what the program gives its page. An app's own controls may answer `/fixture` itself.
- d24b21a: A story host's `width` and `size` resolve once the page has drawn at the new size.
- ba3e422: A story's play can emulate forced colors and motion at full through `host.media({ forcedColors, fullMotion })`, for the rest of the story and its shot; every story starts at the runner's defaults, reduced motion and no forced colors.
- 7c21ea8: `--width` also takes `390`, the PRD's wide phone, and a play's `host.size(width, height)` sets both sides of the viewport for a short landscape or a turn of the device. The story runner shoots and leaves each story at the width it was asked for, whatever its play resized.

### Patch Changes

- 83b79a9: `slotform screens drive` takes an `expect` step before a `shot`: the report prints what the shot should show beside it.
- e035abf: `slotform screens serve --entry` runs a PostgreSQL app whose entry starts its own database: with no server named in the environment, none is asked for.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- b059958: An icon draws when its glyph arrives, in a compiled app too: one first drawn before its file had loaded stayed a grey square. One whose file failed to load is asked for again the next time it is drawn. A story's shot waits for its icons.
- 57266ce: A `slotform screens test` that passes names the widths, modes, states and screens it did not cover. An app that declares plays typechecks without Node's types: `@slotform/screens/plays` and `/host` no longer reach the package's Node sources.
- 3fe974a: `screens test` writes its review report where it reads it, so an empty `--changed` run reports "no case ran" instead of "the run wrote no report".
- f423859: `slotform screens test` runs on Vitest 5.1.2, which serves its browser module under `vitest/browser` alone.
- 214fe47: Include installed app entry imports in the screen preview's initial dependency scan so the theme binding does not reload the browser during story collection.
- df88506: A screen test no longer fails at file setup with "CDP Emulation.setDeviceMetricsOverride timed out" while the dev server is still transforming the app cold. Chrome holds a session's replies until the tab's test frame has loaded, and that load can outlast 30 s, so a call without its own deadline now waits as long as the browser answers its debugging endpoint, up to the test timeout.
- ad0fbba: `slotform screens test` reports the story files, the cases executed and the cases not run, and fails when no case ran, when a screen named with `--screen` ran no case, or when a selected case was skipped. An empty or changed-only run that reaches no screen no longer passes.
- 8dcab5d: `slotform screens test` runs in an app without the api plugin: the module every screen loads no longer imports `@slotform/api`.
- b59e318: `slotform screens test --shots` writes its pictures with Storybook 11.1, which denies writing unless the config allows it.
- c427935: Screens load their HTTP and WebSocket handlers directly with MSW 3. New projects no longer install msw-storybook-addon, which requires MSW 2.
- 17a6f46: `slotform screens serve --watch` serves the web client from Vite's dev server and runs the server under `node --watch`, for working on the app against the seeded server. A served entry reads its public address from `SLOTFORM_SERVE_URL`. A server that stops ends the run with the last lines of its log, and a signal during startup stops the server being started.
- 4f7845c: A shot waits, for up to five seconds, until reads, icons, images and a canvas's arrangement have arrived, so it shows the screen and not its placeholders.
- 2eb22d8: `shoot` and `drive` note, per size, how many messages the page sent on each open socket (its origin and path, never the content), since a socket message may write.
- Updated dependencies [b2f1618]
- Updated dependencies [4c3f6f1]
- Updated dependencies [69b973f]
- Updated dependencies [cb9e289]
- Updated dependencies [2cdeada]
- Updated dependencies [6bdf021]
- Updated dependencies [1518066]
- Updated dependencies [59b3a32]
- Updated dependencies [be0da0b]
- Updated dependencies [e908963]
- Updated dependencies [15c87cf]
- Updated dependencies [5ce28c9]
- Updated dependencies [53d3341]
- Updated dependencies [39fdd72]
- Updated dependencies [97dfcd8]
- Updated dependencies [0959b91]
- Updated dependencies [edbfe5a]
- Updated dependencies [ee8a297]
- Updated dependencies [38095d5]
- Updated dependencies [dd2fe18]
- Updated dependencies [69f3abe]
- Updated dependencies [93f123d]
- Updated dependencies [03ab5c6]
- Updated dependencies [edbfe5a]
- Updated dependencies [183e9d8]
- Updated dependencies [b5ca1c8]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [e8dbdf6]
- Updated dependencies [edbfe5a]
- Updated dependencies [fdc6c26]
- Updated dependencies [de1ec28]
- Updated dependencies [248824f]
- Updated dependencies [5710a2e]
- Updated dependencies [14b1e70]
- Updated dependencies [c44be9b]
- Updated dependencies [909560c]
- Updated dependencies [e221afb]
- Updated dependencies [6b06a7b]
- Updated dependencies [0fce386]
- Updated dependencies [b478245]
- Updated dependencies [8377231]
- Updated dependencies [c267d39]
- Updated dependencies [3c2df99]
- Updated dependencies [ffd8de0]
- Updated dependencies [926b09d]
- Updated dependencies [74a89cd]
- Updated dependencies [214fe47]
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
- Updated dependencies [2cdeada]
- Updated dependencies [a09ad99]
- Updated dependencies [38fa36a]
- Updated dependencies [b59e318]
- Updated dependencies [8c87fcb]
- Updated dependencies [b5ff39d]
- Updated dependencies [b417231]
- Updated dependencies [c427935]
- Updated dependencies [edbfe5a]
- Updated dependencies [84b891e]
- Updated dependencies [edbfe5a]
- Updated dependencies [7079a70]
- Updated dependencies [b3f33e8]
- Updated dependencies [26ca865]
- Updated dependencies [214fe47]
- Updated dependencies [0e05371]
- Updated dependencies [aeb5300]
- Updated dependencies [39728f2]
- Updated dependencies [c427935]
- Updated dependencies [e08f672]
- Updated dependencies [3117e30]
- Updated dependencies [5040bdf]
- Updated dependencies [edbfe5a]
- Updated dependencies [0e05371]
- Updated dependencies [237aee0]
- Updated dependencies [42adbda]
- Updated dependencies [e9a25ec]
- Updated dependencies [b2f1618]
- Updated dependencies [d0a2ccb]
- Updated dependencies [bca8995]
- Updated dependencies [74f63dc]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [08e7243]
- Updated dependencies [be2247b]
- Updated dependencies [2cdeada]
- Updated dependencies [0de9273]
- Updated dependencies [5c3f641]
- Updated dependencies [ecacf97]
- Updated dependencies [47a1fa6]
- Updated dependencies [c427935]
- Updated dependencies [26ca865]
- Updated dependencies [214fe47]
- Updated dependencies [cfa0527]
- Updated dependencies [927ab9b]
- Updated dependencies [0ab5fba]
- Updated dependencies [c427935]
- Updated dependencies [c427935]
- Updated dependencies [edbfe5a]
- Updated dependencies [75490d9]
- Updated dependencies [edbfe5a]
- Updated dependencies [b478245]
- Updated dependencies [2ee3c47]
- Updated dependencies [cf7975e]
- Updated dependencies [e539d35]
  - @slotform/query@0.4.0
  - @slotform/api@0.4.0
  - @slotform/ui-core@0.4.0
  - @slotform/cli@0.4.0
  - @slotform/react@0.4.0
  - @slotform/vite@0.4.0

## 0.3.0

### Minor Changes

- 8d60035: The sidebar is one tree of plain places, groups and footer places; a group is plain or switched, and a switched group keeps the viewer on the same place when its option changes. The hidden sidebar peeks from the window's start edge, and touch opens the places in a start-edge drawer. The touch sheet is Base UI's Drawer, the touch picker list its Combobox, the code input its OTPField, Row progress its Progress and Avatar its Avatar. Picker splits into `Picker`, `PickerList` and `PickerSegments`; Table's in-cell edit, Form's steps, Columns' board, Stats' counts, Row's entry and the room density go; `@slotform/ui-core/variants` splits into `@slotform/ui-core/roster/<part>`. The UI is drawn left to right only. A read's options are a union by kind. `query` owns `@tanstack/react-query` and fills the router's context through `useRouterContext`, so a native app with `query` installs it and `react` no longer names it. `@slotform/native-ui` is no longer published. Every rename and removal is a row in `docs/procedures/consumer-migration.md`.

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/ui-core@0.3.0
  - @slotform/query@0.3.0
  - @slotform/react@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Patch Changes

- bfef2b8: An app's own Better Auth plugin endpoints have screens fixtures: `defineFixtures<AppRouter & AuthEndpoints<typeof callbacks>>` (`AuthEndpoints` from `@slotform/auth/screens-fixtures`) types them at their path under `/api/auth`, and the workbench answers every prefix but the oRPC endpoint's in plain JSON, the wire Better Auth's client reads.
- e0e62c3: The Shell draws no empty switcher region; a touch row's title keeps its reading width and its end group steps under it; a short table column fits its values; one Pane a page draws the breadcrumb trail; a record head's overline is never cut and breaks only between parts; a row's line breaks a URL at its separators and never widens its row; a canvas that opens on a chosen node keeps every other node whole at the pane's start and clear of the zoom stack, and where no pan does that its place wins and the region says so (`data-place-wins`).
- c8e624f: `@slotform/screens/browser` exports `browserProject(env)`, the browser half of a Vitest run over Storybook stories in the shared Chrome, with `PHONE` and `DESKTOP`, and its screenshot takes an `element`, shot as the part of the element's box the viewport shows; `@slotform/screens/settle` exports how a drawn page settles after a mount or a resize. The generated screens Vitest config takes its browser half from `browserProject`.
- cedbe2b: `slotform screens test` runs axe at each width it checks, beside the render walk, and each axe finding names its width; the a11y addon's pass at the restored starting viewport is off. `target-size` passes over a target that a clipping box hides entirely (`AXE_EXCEPTIONS`), and `canvas-open` over a canvas whose chosen node's place won (`data-place-wins`). `shoot` and `drive` run the same axe pass from the injected page code; axe-core is now a dependency of the package.
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
  - @slotform/api@0.2.0
  - @slotform/vite@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/query@0.2.0
  - @slotform/react@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/api@0.1.1
  - @slotform/query@0.1.1
  - @slotform/react@0.1.1
  - @slotform/vite@0.1.1
