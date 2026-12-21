# Consumer migration

**Active migration, not the next contract.** Bring existing consumers onto the split packages. The [framework review](redesign.md) is not part of this migration. Finish when each consumer generates, checks and exercises the affected surfaces on the release.

How a consumer moves onto Slotform as it stands now: the Node floor, the check
that lists every import that no longer resolves, the app's names, the imports that move, the
renames, the behaviour that changes, and what to run after. It covers a consumer pinned to any
Slotform commit before the split that made `@slotform/query`. Moving the pin to a published version is
[consumer version move](../../README.md#consumer-version-move); the version rule is in
[publishing](../../README.md#the-version-rule). A consumer is migrated in its own
repository, after Slotform, and Slotform never edits it.

## Before you start

- **Node.** Every Slotform package declares `engines.node` as `>=24.14.0`. The consumer's CI image,
  deploy image and local runtime are on 24.14 or later.
- **Peers.** Read each Slotform package's `peerDependencies` and match them. The ones that moved are
  Vite `^8`, MSW `^3` (`@slotform/screens`), TypeScript 7, and for a phone app
  Expo SDK 58, React Native 0.88, React 19.3. Babel stays on 7.
- **Required peers.** The libraries whose types or instance cross into the app are peers of the
  Slotform packages,
  so the app lists each required one itself, at a version inside the peer range. `slotform init` and
  `slotform add` write them in a new app; an existing app adds them by hand from each installed
  `node_modules/@slotform/*/package.json` (every `peerDependencies` entry not marked optional).
  The floors that rose: `zod` `^4.6.7`, `drizzle-orm` `^0.45.4`, `hono` `^4.13.19`, `@orpc/client`
  and `@orpc/server` `^1.16.2`, `react` and `react-dom` `^19.3.0`, `react-native` `^0.88.0`.
- **The plugins' footprint.** Each plugin's `dependencies` and `devDependencies` are what `slotform add` writes, and the
  generated files import them from the app. An existing app adds the ones it lacks by hand. The set
  that moved is react's: `@babel/core`, `@rolldown/plugin-babel`, `@vitejs/plugin-react` `^6`,
  `babel-plugin-react-compiler`, `@tanstack/router-generator` and `@tanstack/router-plugin`. Without
  `@rolldown/plugin-babel`, `slotform build` fails with `ERR_MODULE_NOT_FOUND` from the generated
  vite config.
- **TypeScript 7 types.** TypeScript 7 keeps `types` at `[]`, so a tsconfig project whose files use Node
  globals or `node:` modules names `"types": ["node"]`. An app project that reaches Node through a
  seed or a shared package names it too.
- **One copy of each Slotform package.** The lockfile holds one version of each `@slotform/*` package.
- **The app's own vite.** `slotform dev` and `slotform build` fail with `VITE_NOT_INSTALLED` when the app
  does not list `vite` in its own dependencies.
- **The binding.** The read and act hooks reach data through a port that the `query` plugin provides. Add
  `@slotform/query` and its peer `@tanstack/react-query` (drop `@orpc/tanstack-query`) to
  the dependencies and `query()` after `api()` in `slotform.config.ts`. An Expo app mounts the [query provider](../../plugins/query/guide/provider.md) itself. Without the port every read hook throws on its first render;
  `useAttempt` alone works without one.
- **Measure first.** Move [the app's names](#the-apps-names) and install the new release, then run
  the consumer's typecheck without changing another file. Every import that no longer resolves is
  a TypeScript error: TS2307 for a subpath that is gone, TS2305 or TS2724 for a name the target no longer exports. Group the errors by specifier
  to get the count per row of the tables below. An app whose root `tsconfig.json` only holds
  `references` checks nothing under `--noEmit`; run `tsc -b --force` there instead.

  ```sh
  pnpm exec tsc --noEmit | grep -E "TS(2307|2305|2724)" | grep -oE "@slotform/[^\"']+" | sort | uniq -c | sort -rn
  ```

  A `.d.ts` that a package no longer ships also fails here. A rename that keeps its specifier and
  name changes nothing the compiler sees: a prop or a returned field (under Renames) is checked by
  reading the failing call sites.

## The app's names

Every name the app takes from Slotform is in the `slotform` namespace. The app moves each name in one pass, before the install, so the tables below read in the
new scope. Each step ends on a **Check:** run from the app's root; a check prints nothing when the
step is done.

### Dependencies and imports

In `package.json` each `@fcalell/plugin-<name>` becomes `@slotform/<name>` and each other
`@fcalell/<name>` (`cli`, `ui-core`, `typescript-config`, `biome-config`) becomes
`@slotform/<name>`, at the caret of the release. Every import specifier, `tsconfig.json`
`extends` and `biome.json` `extends` moves the same way; the plugin form goes first, so
`@fcalell/plugin-db` lands on `@slotform/db` and never on `@slotform/plugin-db`.

**Check:** `git grep -n -E '@fcalell/(plugin-|cli|ui-core|typescript-config|biome-config)|@slotform/plugin-'`

### The config file

`stack.config.ts` is `slotform.config.ts` (`git mv stack.config.ts slotform.config.ts`), and every
script or tsconfig `include` that names the file names the new one.

**Check:** `git ls-files stack.config.ts; git grep -n -F 'stack.config'`

### The generated folder

The generated folder is `.slotform/`. The name moves in `.gitignore`, in each tsconfig `include`
and `paths` entry (`.slotform/*.d.ts`, `.slotform/worker`), in `biome.json`'s `extends`
(`./.slotform/biome.json`) and in references to the generated guide, `.slotform/guide.md`.
The old `.stack/` folder is deleted; `slotform generate` writes the new one.

**Check:** `git grep -n -E '(^|[^A-Za-z0-9_])\.stack([^A-Za-z0-9_-]|$)'`

### Scripts

Each `package.json` script and CI step that runs `stack <command>` runs `slotform <command>`
(`"dev": "slotform dev"`, `pnpm exec slotform deploy`).

**Check:** `git grep -n -w stack -- '*package.json' '.github/**'`

### Virtual modules

Each `virtual:stack-<name>` import, and each tsconfig `paths` key that names one, is
`virtual:slotform-<name>`: the routes import `virtual:slotform-operations` (a consumer written before `stack-procedure` was renamed imports `virtual:stack-procedure`), and a Storybook preview
that composes the providers imports `virtual:slotform-providers`.

**Check:** `git grep -n 'virtual:stack-'`

### Code names

`StackConfig` is `SlotformConfig`, `StackError` is `SlotformError` and `stackContext` is
`slotformContext`.

**Check:** `git grep -n -w -E 'StackConfig|StackError|stackContext'`

### Environment variables

Each `STACK_<name>` env var is `SLOTFORM_<name>`. The root
`.dev.vars` holds `SLOTFORM_DEV` in place of the old line, a shell or CI step that turns on the
CLI's debug output sets `SLOTFORM_DEBUG`, and app code reads `SLOTFORM_ORIGIN` and
`SLOTFORM_LISTENER` (a Node listener's origin and kind) and, in a `slotform screens serve --entry`
file, `SLOTFORM_SERVE_DIR` and `SLOTFORM_SERVE_PORT`. The names move in `.env` files, `.dev.vars`,
the root `wrangler.toml` `[vars]`, CI env and the app's code. A secret on the deploy target under
an old name is set again under the new one, since no package reads the old name: `wrangler secret put SLOTFORM_<name>` on Cloudflare,
the process environment on a Node host.

**Check:** `git grep -n -E '\bSTACK_[A-Z]' | grep -v STACK_ORDER; ls -A | grep -E '^\.(env|dev\.vars)' | xargs -r grep -n -E '\bSTACK_[A-Z]'`, and on Cloudflare `pnpm exec wrangler secret list | grep STACK_`

### Migration markers

A committed SQL migration's markers read `-- slotform:fts` and `-- slotform:fts-drop`; an
`allow-destructive` line is read by nothing, since `slotform db generate` reviews a drop. Each `-- stack:` line in `src/migrations` is rewritten in place,
its name and hash kept.

**Check:** `git grep -n -e '-- stack:'`

### Client headers

The `x-slotform-client-*` headers are generated on both sides, so the app edits nothing. A native
build installed before the move sends the old header, so a phone app ships a new native build with
the move.

**Check:** `git grep -n 'x-stack-'`

## Imports that move

One row per old specifier and target; a list in the name column moves together under the same
names. A bare `@slotform/api/tanstack-query` import is the largest break: it was the whole
client side of the api, and it splits into ui-core (the read model and the hooks) and `@slotform/query`
(the TanStack binding). Rewrite one import statement per new specifier, `type` kept on a type-only
name.

### From `@slotform/api`

| Old specifier | Old name | New specifier | New name |
| --- | --- | --- | --- |
| `@slotform/api/tanstack-query` | `createQueryClient`, `scoped`, `QueryProvider`, `QueryProviderProps`, `useAbility` | `@slotform/query/tanstack-query` | same |
| `@slotform/api/tanstack-query` | `createApiQueryUtils`, `ApiQueryUtils` | `@slotform/query/tanstack-query` | `createApi`, `Api` ([the binding](#the-binding)) |
| `@slotform/api/tanstack-query` | `useRead(selection)` | `@slotform/query/tanstack-query` | `useQuery(selection).data` |
| `@slotform/api/tanstack-query` | `useMutation`, `useQuery` (TanStack's) | `@slotform/query/tanstack-query` | Slotform's `useMutation(mutation)`, `useQuery(query)` |
| `@slotform/api/tanstack-query` | `streamedQuery`, `QueryClient`, `QueryClientProvider`, `useInfiniteQuery`, `useQueryClient`, `useSuspenseQuery` | none | removed: a screen reaches data through `api` alone |
| `@slotform/api/tanstack-query` | `useSelections`, `useDrawsFailure`, `usePainted`, `FrameHolds`, `useFrameRead`, `useWindow`, `useWindowMore` | `@slotform/ui-core/react/read` | same |
| `@slotform/api/tanstack-query` | `useMore` | `@slotform/ui-core/react/read` | `useNextPage(read)` |
| `@slotform/api/tanstack-query` | `Draft`, `useDraft` | `@slotform/ui-core/react/acts` | same |
| `@slotform/api/tanstack-query` | `Run`, `useRun` | `@slotform/ui-core/react/acts` | `Attempt`, `useAttempt` |
| `@slotform/api/tanstack-query` | `ScopeBoundary` | `@slotform/ui-core/react/scope` | same |
| `@slotform/api/tanstack-query` | `More`, `WindowView`, `Datum`, `Drawn`, `DrawnPhase`, `Fielded`, `Held`, `Holds`, `Lifted`, `QueryOf`, `Query`, `ReadHow`, `ReadKind`, `Selection`, `Sorting`, `WindowState`, `combine`, `isRead`, `isSelection`, `lift`, `moreOf`, `pagesOf`, `paints`, `sameQuery`, `windowOf` | `@slotform/ui-core/read` | same |
| `@slotform/api/tanstack-query` | `isPlaceholder` | none | removed: a selector runs only on real values |
| `@slotform/api/tanstack-query` | `drew`, `Issue`, `isThenable` | `@slotform/ui-core/acts` | same |
| `@slotform/api/tanstack-query` | `heldAct`, `issues`, `refusal` | `@slotform/query/acts` | same |
| `@slotform/api/tanstack-query` | `read` | `@slotform/query/read` | same |
| `@slotform/api/tanstack-query` | `ability`, `PackedRulesLike` | `@slotform/query/ability-client` | same |
| `@slotform/api/tanstack-query` | `preload` | `@slotform/query/preload` | same |
| `@slotform/api/tanstack-query` | `QueryListeners` | `@slotform/ui-core/listen` | same |
| `@slotform/api/tanstack-query` | `ScopeIds` | `@slotform/ui-core/scope` | same |
| `@slotform/api/tanstack-query` | `RouterClient` | `@slotform/api/client` | same |
| `@slotform/api/read` | `Selection`, `ReadKind`, `QueryOf`, `Sorting`, `Query`, `ReadHow`, `WindowPage`, `WindowState`, `Datum`, `Lifted`, `Fielded`, `lift`, `DrawnPhase`, `Drawn`, `paints`, `isSelection`, `moreOf`, `sameQuery`, `combine`, `SortSchema`, `planSelections`, `isRead`, `Held`, `planFrame`, `pagesOf`, `windowOf`, `readsOf`, `readKey`, `dev`, `Holds`, `NO_HOLDS`, `holdsOf`, `holdReads` | `@slotform/ui-core/read` | same |
| `@slotform/api/read` | `isPlaceholder`, `heldPlaceholder` | none | removed: a selector runs only on real values |
| `@slotform/api/read` | `HeldResult` | `@slotform/ui-core/read` | `ReadResult` |
| `@slotform/api/read` | `Marks`, `createMarks` | `@slotform/ui-core/read` | `Flags`, `createFlags` |
| `@slotform/api/read` | `read`, `withRead`, `isStreamQuery`, `retryOnce`, `watchUnheld`, `ensurePages` | `@slotform/query/read` | same (`holdOf` and `withHold` removed) |
| `@slotform/api/acts` | `Issue`, `isThenable`, `drew`, `Unreached` | `@slotform/ui-core/acts` | same |
| `@slotform/api/acts` | `RunState`, `startRun`, `holdSave` | `@slotform/ui-core/acts` | `AttemptState`, `startAttempt`, `keepSave` |
| `@slotform/api/acts` | `issues`, `refusal`, `retries`, `heldAct`, `watchActs`, `Reach`, `guardReach` | `@slotform/query/acts` | same |
| `@slotform/api/scope` | `ScopeIds`, `ScopeSchema`, `registerScope`, `releaseScope`, `registeredScope`, `mergeScope` | `@slotform/ui-core/scope` | same |
| `@slotform/api/scope` | `withScope`, `scoped` | `@slotform/query/scope` | same |
| `@slotform/api/ability-client` | `ability`, `composeAbility`, `orgRules`, `PackedRulesLike` | `@slotform/query/ability-client` | same |
| `@slotform/api/ability-client` | `registerApiClient`, `getRegisteredApiClient` | `@slotform/api/client` | same |
| `@slotform/api/listen` | `QueryListeners` | `@slotform/ui-core/listen` | same |
| `@slotform/api/listen` | `listenQueries` | `@slotform/query/listen` | same |
| `@slotform/api/preload` | `preload` | `@slotform/query/preload` | same |
| `@slotform/api/types` | `ProcedureCall`, `InputOf`, `OutputOf` | `@slotform/ui-core/form` | same |
| `@slotform/api/lib/selection` | `selectionWhere` | `@slotform/api/lib/chosen` | `chosen` with `sqlMembers`, then `eachMember` |

`read` changed shape. ui-core's `Query` has a `key: string` (its query's hash) and `options`
(`ReadOptions`, TanStack's query options), so code that reads `someRead.options.queryKey` keeps
working. The selection symbol is `Symbol.for("@slotform/ui-core/selection")`.

### From `@slotform/react-ui`

| Old specifier | Old name | New specifier | New name |
| --- | --- | --- | --- |
| `@slotform/react-ui/lib/clock` | `useClock` | `@slotform/ui-core/react/clock` | same |
| `@slotform/react-ui/lib/confirm` | `ConfirmEntry`, `confirm`, `Question`, `ask`, `dismissConfirmation`, `useConfirmations` | `@slotform/ui-core/react/confirm` | same |
| `@slotform/react-ui/lib/words` | `WordsProvider`, `useWords` | `@slotform/ui-core/react/words` | same |
| `@slotform/react-ui/lib/act` | `placed` | `@slotform/ui-core/acts` | same |
| `@slotform/react-ui/lib/act` | `Acting` | `@slotform/ui-core/react/acts` | same |
| `@slotform/react-ui/lib/act` | `Runnable` | `@slotform/ui-core/react/acts` | `Attemptable` |
| `@slotform/react-ui/lib/act` | `ActSheetProps` | `@slotform/react-ui/components/sheet` | same |
| `@slotform/react-ui/lib/act` | `sheetOf` | `@slotform/react-ui/components/sheet` | `ActSheet`, rendered by the act's sheet component ([behaviour that changes](#behaviour-that-changes)) |
| `@slotform/react-ui/components/form` | `FormSubmit` | `@slotform/ui-core/form` | same |
| `@slotform/react-ui/lib/mark` | `AppMark`, `MarkProvider`, `useMark`, `Lockup` | `@slotform/react-ui/lib/lockup` | `AppLockup`, `LockupProvider`, `useLockup`, `Lockup` |
| `@slotform/react-ui/components/shell` | `Place` | same | `Panes` |
| `@slotform/react-ui/components/thread` | `MessageSlots` | same | `MessageRegions` |
| `@slotform/react-ui/components/bar-chart` | `BarSlots` | same | `BarRegions` |

### From `@slotform/auth`

| Old specifier | Old name | New specifier | New name |
| --- | --- | --- | --- |
| `@slotform/auth/expo` | `signInWithGoogleNative`, `NativeGoogleSignInConfig` | `@slotform/auth/expo/google` | same |
| `@slotform/auth/expo` | `signInWithAppleNative`, `NativeAppleSignInOptions` | `@slotform/auth/expo/apple` | same; `requestedScopes` is `AppleAuthenticationScope[]` |

### From `@slotform/native-ui`

This package is no longer published. The table maps reusable helpers only. There is no replacement component import for the old native screens. Inventory those screens, including thread and chart regions, before moving the app. Follow [Expo setup](../../plugins/expo/guide/add-a-phone-screen.md) for routing and app-owned UI.

| Old specifier | Old name | New specifier | New name |
| --- | --- | --- | --- |
| `@slotform/native-ui/lib/confirm` | `ConfirmEntry`, `confirm`, `Question`, `ask`, `dismissConfirmation`, `useConfirmations` | `@slotform/ui-core/react/confirm` | same |
| `@slotform/native-ui/lib/words` | `WordsProvider`, `useWords` | `@slotform/ui-core/react/words` | same |
| `@slotform/native-ui/lib/words` | `Words` | `@slotform/ui-core/tokens` | same |
| `@slotform/native-ui/lib/net` | `listen` | `@slotform/query/net` | same |
| `@slotform/native-ui/lib/act` | `placed` | `@slotform/ui-core/acts` | same |
| `@slotform/native-ui/lib/act` | `Acting` | `@slotform/ui-core/react/acts` | same |
| `@slotform/native-ui/lib/act` | `Runnable` | `@slotform/ui-core/react/acts` | `Attemptable` |
| `@slotform/native-ui/components/form` | `FormSubmit` | `@slotform/ui-core/form` | same |
### From `@slotform/ui-core` and `@slotform/screens`

| Old specifier | Old name | New specifier | New name |
| --- | --- | --- | --- |
| `@slotform/ui-core/fold` | `actsSplit`, `rowOneLine`, `rulesOneRow`, `definitionsOneRow`, `actsStackedMax`, `ROW_TITLE_LINES` | `@slotform/ui-core/overflow` | same |
| `@slotform/ui-core/read` | `FrameForm` | same | `FrameShape` |
| `@slotform/ui-core/window` | `Slot` | same | `WindowEntry` |
| `@slotform/ui-core/variants` | every other name | `@slotform/ui-core/roster/<part>`, the file of the part it styles, or `@slotform/ui-core/roster/shared` for a set no one part owns | same |
| `@slotform/ui-core/variants` | `PAGE_HEAD_ROOM` | removed with the room density | drop it |
| `@slotform/ui-core/variants` | `LINE_IN` | `@slotform/ui-core/roster/shared` | `FLOW_IN` |
| `@slotform/ui-core/chart` | `TIME_ROOM` | same | `TIME_SPACE` |
| `@slotform/ui-core/drag` | `DRAG_HOLD` | same | `DRAG_DELAY` |
| `@slotform/ui-core/paint` | `holdFor` | removed: an answer is never held for the paint | drop it, and `QueryProvider`'s `hold` |
| `@slotform/ui-core/tokens` | `Holds` | same | `ContrastGrounds` |
| `@slotform/ui-core/tokens`, `@slotform/ui-core/descriptors`, `@slotform/ui-core/list-state` | `LoadingSlot`, `TableRowSlots`, `ChoiceSlots`, `OptionSlots` | same | `LoadingRegion`, `TableRowRegions`, `ChoiceRegions`, `OptionRegions` |
| `@slotform/screens/floors` | default export | `@slotform/screens/checks` | default export |

### Removed with no replacement

These were exported at the pinned commit, no longer are, and neither consumer imports them. A
consumer that does has no named successor: it stops using them, or copies the few lines it needs.

- **`@slotform/api`:** `InferRouter`, `EntityRegistry`, `createEntityRegistry`, `createSlugify`,
  `apiOptionsSchema`, `selectedIds`, `fetchOrgRules`, `ORG_RULES_QUERY_KEY`, `orgRulesQueryKey`
  (the org-rules query is internal to `useAbility`), `schemaOf` (the provider answers it through
  the port), `draftFor`, the `./node/codegen`, `./node/types` and `./lib/selection` subpaths.
- **`@slotform/react-ui`:** `useDerivedForm`, `DerivedFrame`, `WithReads`, `PickerListShape`, `Wiring`,
  `plexSans` (off `./node/fonts`), `spacing` and `textSize` (off `./lib/media`), the
  `./components/toast` and `./showcase/*` subpaths.
- **`@slotform/ui-core`:** `asChip`, `ROSTER`, `componentDir`, `PLATFORMS`, `WAIT_DELAY`, `ACT_DELAY`,
  `timings`, `raisedGroundTokens`, `softGroundTokens`, `isStatus`, `isStatusCell` (use
  `isStatusFact`), `SLOP`, `DRAG_SLOP`, `Pointer`, `SHELL_COLUMN_PHONE`, `SetChoice`, `chipWidth`,
  `toHeld`, `UNIT_WIDTHS`, `TAB_COUNT_MAX`, `PICKED_GLYPH`, `termSet`, `termLabel`, and the variant
  constants `LinkFit`, `ITEM_PILLS`, `TOGGLE_THUMB`, `CURRENT_BAR`, `FILL_Y`, `TRAVEL_Y`,
  `FILL_FADE`, `RADIO_DOT`, `ITEM_FACTS`, `ClassProp`, `matrixCells`, `FAMILIES`, `Family`,
  `PAGE_BODY_TOAST_ROOM`, the
  `./variants` subpath, and these of its names: `Variant`, `VariantProps`, `ImageState`,
  `TableRowState`, `PlaceTabState`, `CHECK_MARK`, `LIFT`, `IMAGE_TILE_NARROWEST`, `ROW_TEXT`,
  `YIELDS_LAST`, `EMPTY_COLUMN`, `EMPTY_TEXT`, `EMPTY_MARK`, `CHART_CONTROLS`, `DOCK_PROGRESS`,
  `ITEM_FACT`, `PAGE_TOP_BAR_START`, `PAGE_TOP_BAR_END`, `PAGE_BODY_TOAST_SPACE`, `SEGMENT_GROUND`,
  `SHELL_TAB_BAR`, `SWITCHER`, `TOOLBAR`, `placeTab`, `placeTabLabel`, and the content-tone helpers
  `bannerContentTone`, `buttonContentTone`, `changeContentTone`, `imageContentTone`,
  `placeTabContentTone`, `ruleArrowContentTone`, `stageContentTone`, `statusContentTone` and
  `toastContentTone`.
- **`@slotform/auth`:** `getStatements`, `BakedPasskey`, `AbilitySubjects`, `AbilityFor`, `PackedRule`.
- **`@slotform/cloudflare`, `@slotform/react`, `@slotform/db`, `@slotform/expo`, `@slotform/screens`, `@slotform/cli`:**
  `CloudflareOptions`, `CodegenWranglerPayload`, `WranglerRouteSpec`, `ReactOptions`, `AppIcon`,
  `BUSY_TIMEOUT_MS`, `VersionGateOptions`, `versionHeaders`, walk's `Finding`, `format`,
  `Exception`, `WalkOptions` and `alignFindings`, `ParamValues`, `ChannelFixtures`, `Shift`, the
  cli's `FIRST_PARTY_PLUGINS`, `PLUGIN_NAMES`, `PluginName`, `CollectedPlugin` and the
  `./codegen` subpath.

## The binding

The app's client is `api`, made once:
`export const api = createApi<AppRouter>(config)` in `src/app/lib/api.ts` (`config` is the old
`createClient` config without `schema`). Each site moves:

| Old | New |
| --- | --- |
| `orpc.x.y.read(input)`, `.pages(input)`, `.window(input)` | `api.x.y.query(input)`: the paging follows the operation's `paginated` |
| `useQuery(orpc.x.y.queryOptions({ input }))` | `useQuery(api.x.y.query(input))`, a state `{ data, status, error, refreshing }`: `isError` is `status === "failed"` |
| `useMutation(orpc.x.y.mutationOptions())`, `m.mutateAsync(input)` | `const send = useMutation(api.x.y.mutation())`, `send(input)` |
| `act={orpc.x.y}` on a `Form`, `Sheet`, `Gate` or `Thread` | `act={api.x.y.mutation()}` |
| `orpc.x.y.call(input)` | a mutation through `useMutation`; a query through `api.x.y.query` |
| `queryClient.invalidateQueries({ queryKey })` for a Refresh act | `useRefresh()(query)` |
| `queryClient.setQueryData`, `meta: { skipAutoInvalidation: true }`, an invalidation table | declare `reads` and `writes` on the operations; a mutation refreshes what its writes meet |
| `scoped(orpc, ids)` | `scoped(api, ids)` |
| `Read<T>`, `ReadKind`, `ReadHow`, `QueryOf<I>`, `isRead`, `readOf` | `Query<T>`, `QueryKind`, `QueryHow`, `FilterOf<I>`, `isQuery`, `queryOf` |
| `ProcedureCall`, `pathOf(act)` | `Mutation<I, O>`, `act.path` |
| `x-slotform-reads`, `x-slotform-writes` response headers | none: the generated schema carries `reads` and `writes` |

## Renames

These are not visible to the import check. Search for each.

| Where | Old | New |
| --- | --- | --- |
| The result of `useFrameRead` and `useFrame` | `marks` (the frame's busy, stale and paused flag) | `flags` |
| `FrameState` | `form` | `shape` |
| `Lockup` | `logo` prop | removed |
| Roster and showcase prose | "frame" for a layout part | "container": `SHELL_FRAME` is `SHELL_CONTAINER`; guide pages `frames.md` are `containers.md` in react-ui |
| Showcase scenes | `src/roster/frames/`, `Frame`, `ShowcaseFrame`, `FRAMES_DIR` | `src/roster/scenes/`, `Scene`, `ShowcaseScene`, `SCENES_DIR` |
| `@slotform/screens` options | `ScreensMainOptions.floors` | `checks` |
| CLI guide | `gap.md`, guide key `gap` | `shortfall.md`, guide key `shortfall` |
| A plugin contributing a node boot task | `node.slots.bundleEntries`, type `BundleEntry`, `boot` an expression | `node.slots.bootEntries`, type `BootEntry`, `boot` a function of `copied(to)` returning the expression: a file the task reads is `copied(<its copy's to>)`, in place of a `new URL("./<to>", import.meta.url)`; the task now also runs from the source entry |
| `Draft` (`@slotform/ui-core/react/acts`) | `ended` (`"failed" \| "missing" \| undefined`) | `ended` is a boolean; the reason is `endedBy` |
| `splitFacts` (`@slotform/ui-core/list-state`) | `{ status, warnings, chips, marks, words }` | `{ facts, quiet }`: every fact in order, tagged by `kind`, every status kept |
| `@slotform/ui-core/roster/form`, `@slotform/ui-core/roster/row` | `summaryContentTone()`, `rowWarningContentTone()` | `summaryContentTone()` is removed with Form's `steps`; `toneOf(ROW_WARNING)` (`toneOf` from `@slotform/ui-core/roster/shared`) |
| `Leave` (`@slotform/ui-core/leave`) | `press()` then `settle(failed)` | `run(fn)` |
| `useReasonShown` result | none | `{ host, reason }` |
| Guide pages | one `rules.md`, `containers.md`, `content.md`, `canvas.md`, `screens.md` per plugin; ui-core `voice.md` whole | split by topic, each under 600 words; `.slotform/guide.md` lists the new pages after `slotform generate`, and a consumer's own link to a moved section follows its page |
| Scaffold import alias (a new `slotform init` project) | none | `"imports": { "#/*": "./src/*" }` in `package.json` |
| `Table` (`@slotform/react-ui/components/table`) | `onEdit`, a column's `edit` and `locked`, the row regions `editable` and `locked`; `onOpen` required beside `onEdit` | removed: the edit moves to a sheet the row's act opens, `act: (item) => ({ icon, label, sheet: <EditSheet id={item.id} /> })`, `EditSheet` rendering `ActSheet` from `@slotform/react-ui/components/sheet`; `onOpen` is optional |
| `@slotform/ui-core/descriptors` | `CellValue` | removed with the Table's in-cell edit |
| `@slotform/ui-core/list-state` | `tableRecords(items, …)`, `cellEdit`, `cellLocked`, `chooseHead`, `chooseRow`, `chooseAllToggled`, `turnedOver`, `columnFloor`, `TOUCH_FACT_FITS`, `ChangeCellKind`; `TableRecord`'s `editable` and `locked` | `tableRecord(item, …)` for one record; the rest removed |
| `Picker` (`@slotform/react-ui/components/picker`) | `<Picker fit="list">`, its types `PickerListProps`, `PickerListOneProps`, `PickerListSetProps`, `PickerListBody` | `<PickerList>` from `@slotform/react-ui/components/picker-list`, the same props without `fit`; the types keep their names there |
| `Picker` | `<Picker fit="segments">` over choices, its type `PickerSegmentsProps` | `<PickerSegments>` from `@slotform/react-ui/components/picker-segments`, the same props without `fit` |
| `Picker` | `<Picker fit="segments">` over links (`{ label, href }`), `PickerTabsProps` | removed: a place's tabs are a `Toolbar`'s `tabs` |
| `Picker`, `PickerList`, `PickerSegments` | `optional`, `error`; `fit` `row` and `pill`; `PickerMenuProps`, `PickerProps` over every fit | removed; `PickerProps` is the menu pick of one (`PickOneProps`) or several (`PickSeveralProps`) |
| `PickerList`'s `option` map (`OptionRegions`, `@slotform/ui-core/list-state`) | `blocked`, `group` | removed: `optionsOf` returns a flat list |
| `@slotform/ui-core/pick` | `linked`, `scrollEdges`, `paintedGroups` | `linked` and `scrollEdges` removed; `paintedOptions()` |
| `@slotform/ui-core/list-state` | `choose`, `chosenOf`, `OneChoice`, `OptionChoice` | removed |
| `@slotform/ui-core/roster/picker` | `picker` (its `fit` matrix), `PickerFit` | `PICKER_BAR` (the bar and row face), `PICKER_PILL_FACE` |
| `Button` (`@slotform/react-ui/components/button`) | `wait` (seconds left of a delay) | removed: a delayed act is `blocked` with a sentence until it opens |
| `Switch`, `Slider` | `optional`, `error` | removed: each takes the field's `label` and `description` |
| `@slotform/ui-core/action-bar`, `@slotform/ui-core/roster/action-bar` | `FIT`, `ActionBarFit` | removed: an `ActionBar` has no fit |
| `@slotform/ui-core/list-state` | `filterEmpty` | removed |
| `FileItem` (`@slotform/ui-core/descriptors`) | `change`, `onOpen` | removed: a file row is opened by its `href` |
| `@slotform/ui-core/descriptors` | `FieldBinding` | removed: nothing draws a field from a binding |
| `@slotform/ui-core/descriptors` | `ToolbarFilter<V>` | `ToolbarFilter`, with no type parameter: a pick of one over `string \| null` or of several over `string` |
| `Form` (`@slotform/react-ui/components/form`) | `steps`, `StepModel`, the `step` of a group model, `stepStates`, `answerOf`, `summaryOf` (`@slotform/ui-core/form`), `words.continue`, `words.edit`, `FORM_FIELD_SUMMARY_GLYPH` (`@slotform/ui-core/roster/form`) | removed: a form asks all its groups at once; no consumer passes `steps` |
| `Columns` (`@slotform/react-ui/components/columns`) | `fit`, the `board` layout, `ColumnsFit` and the `column` width | removed: `Columns` stands two to a row; drop `fit="half"` in martechthings (`projects/$project/index.tsx` 2 sites, `-components/home-counts.tsx` 2, `pages/-components/facet-screenshots.tsx` 1) |
| `Stats` cell and meter (`@slotform/react-ui/components/stats`) | `counts`, `CountLink` (`@slotform/ui-core/descriptors`), `COUNT_LINKS` (`@slotform/ui-core/roster/stats`) | removed: say the counts in the cell's `line`; no consumer passes `counts` |
| `Row` item (`@slotform/ui-core/descriptors`) | `entry`, `RowEntry`, `FieldControl` | removed: add a value with the row's `act` opening a `sheet` with a `Form`; martechthings' sitemap row (`onboarding/-components/import-step.tsx`) opens its `ImportSheet` |
| `Row` item (`@slotform/ui-core/descriptors`) | `steps` | removed: say the steps in the row's `line` or its facts; martechthings' sitemap row drops them with its `entry` |
| `Panes` (`@slotform/react-ui/components/shell`) | `distance="room"`, the `room` density (`"room"` in `DENSITIES`, `ROOM_CANVAS`, `ROOM_TYPE_SIZE`, `roomTokens`, `roomScope`, `roomMeasureTokens`, `roomUnitFor` in `@slotform/ui-core/emit` and `tokens`, `ROOM_SCOPE`, `data-density="room"`) | removed: drop the prop; stead's TV screens draw at touch density (`packages/server/src/app/routes/tv/-components/frame.tsx`, 3 sites) |
| `@slotform/ui-core/tokens` | `PIXEL_DENSITIES`, `PixelDensity` | `DENSITIES`, `Density`: with the room gone they are the same two values |
| `PlaceSpec` (`@slotform/ui-core/descriptors`) | `group` | removed: a group holds its places, `groups={[{ label, places }]}` on the `Shell`; move each place that names a group into that group's `places` (martechthings' 34 places, trackvault hub's `place()` helper) |
| `Shell`'s `groups` (`ShellGroup`, `@slotform/react-ui/components/shell`) | `GroupSpec` (`@slotform/ui-core/descriptors`), a group's `icon` and `switcher` | `ShellGroup` is `{ label, places }` or a switched group `{ label, options, value, placeholder, act, places: (option) => PlaceSpec[] }`: the switcher's fields stand on the group without `onChange`, and the Shell keeps the viewer on the same place when the option changes. martechthings moves Project, Data layer, Report suite and CDP instance to it, and its `assetGroup` and kept-place code go |
| `Words` (`@slotform/ui-core/tokens`) | `dockSidebar`, `foldSidebar` | `showSidebar`, `hideSidebar` |
| `@slotform/ui-core/roster/shell` | `SHELL_RAIL`, `SHELL_RAIL_REGION`, `SHELL_RAIL_PANEL`, `SHELL_RAIL_ENTRY`, `SHELL_RAIL_GLYPH`, `SHELL_RAIL_MOTION`, `SHELL_COLUMN_AT`, `SHELL_COLUMN_MOTION`, `SHELL_COLUMN_FLOAT`, `SHELL_CONTAINER`, `SHELL_SIDEBAR_REGION`, `SWITCHER_ROOM`, `SHELL_PAGE_SLIDE` | removed with the rail; the hidden sidebar's peek and the touch drawer draw from `SHELL_PEEK_EDGE`, `SHELL_PEEK` and `SHELL_DRAWER` |
| `@slotform/auth/ability` | `PackedRules<TAbility>`; `packAbility` and `unpackAbility` generic over the ability | `PackedRuleSet<Tuple>`, marked with the ability's `[action, subject]` pairs; both generic over that `Tuple`, inferred from the ability |
| `TableRowRegions` (`@slotform/ui-core/descriptors`) and `TableRecord` (`@slotform/ui-core/list-state`) | `M`, one menu entry (`more` returns `readonly M[]`) | `M`, the whole menu (`more` returns `M`), default `readonly MenuEntry[]` |

A consumer that keeps its own alias (such as `#src/*`) keeps working. Taking the scaffold's
`#/*` means renaming every `#src/` import in the app.

## Behaviour that changes

Each bullet is what the consumer does.

**Reads and the client**

- Mount the binding: `query()` in `slotform.config.ts` provides the `QueryProvider` that carries the
  query client and the read port. A component tree that renders a read hook outside it (a portal drawn outside the
  providers) wraps its content in `PortProvider` from `@slotform/ui-core/react/port`.
- `ScopeBoundary` registers its ids in a layout effect and renders its children once they are
  committed, and a change in the ids' values remounts the subtree. Any state held under a boundary
  resets when the scope changes; keep state that must survive above it.
- `useDraft`'s `failed` is required. Pass it where it was omitted.
- `scoped(...).x.window()` no longer throws, and a 4xx with a blank message toasts the generic
  sentence. Delete workarounds for either.
- Every `read(..., { kind: "stream" })` returns `StreamRead<T>` with `stop()`. An app that wrote its
  own streaming reducer uses `streamRead` from `@slotform/query/read`.
- A loader that awaited a route's head through the query client (`ensureQueryData`, stead's
  `outline`) awaits `hold(client, head)` from `@slotform/query/preload`. An offline banner that read
  TanStack's `onlineManager` reads `useOnline()` from `@slotform/query/tanstack-query`.
- Keep the phone app’s update handling. Subscribe to the [version gate](../../plugins/expo/guide/version-gate.md#the-update-wall) and verify the app displays an update screen on `426`.
- A phone app's `auth()` takes `expo: true`, which trusts the app's deep-link scheme. With no
  `expo()` in the config it needs `expo: { scheme }`; generate throws otherwise.

**Acts, forms and words**

- An act's `sheet` is an element: a component of the app's that renders `ActSheet`
  (`@slotform/react-ui/components/sheet`), its state its own and its reads its own, the act passing
  only ids. The props an act held were frozen at the press, so a sheet that held state outside its
  form never redrew. Move each `sheet: sheetOf({ … })` or `sheet: { … }` into a component, and each
  sheet the screen drew behind a `useState(false)` flag that an act set into the act's `sheet`;
  delete the flag and the `onDone` that cleared it, since the sheet closes once its form or submit
  resolves. `ActSheet` drawn anywhere but an act's sheet throws.

  ```tsx
  // before
  act: (m) => ({ label: "Change team", sheet: sheetOf({ title: "Change team", description: m.name, form: { act: api.members.update.mutation(), given: { id: m.id }, values: { team: m.team }, fields: { team: { label: "Team" } } } }) })

  // after
  act: (m) => ({ label: "Change team", sheet: <TeamSheet id={m.id} /> })

  function TeamSheet(props: { id: string }) {
    const member = api.members.get.query({ id: props.id });
    return (
      <ActSheet
        title="Change team"
        read={member}
        form={{ act: api.members.update.mutation(), given: { id: props.id }, values: member.at((m) => ({ team: m.team })), fields: { team: { label: "Team" } } }}
      />
    );
  }
  ```

- A sheet form closes only once the promise its `onDone` returns resolves, on the web. A
  rejected `onDone` keeps the sheet open with its reason. Return the promise from `onDone` where the
  sheet should wait.
- An act's sheet closes as the location changes, and an act inside it with `close: true` closes it
  once it resolves: delete any `closeSheet` or flag the app kept to close a sheet after an inner act.
- `Words` has a new `save` key. A consumer that supplies a full translation adds it; a partial
  override needs nothing.
- Clearing an optional number field sends it absent; a required `several` with no `minItems` sends
  `[]`; a hint on a non-string field, or a non-date hint on a `date-time` field, throws at derive.
  Fix the schema that trips it.
- A row's facts draw every status, the first leading the line, on the web. A consumer that
  relied on a second status being dropped removes it from `facts`.
- A row's text group gives way at its two-fifths floor at the default weight on the web, the
  Pane head's included. Look at a headed row and a phone row with a long title.
- A `QrCode` whose value is too long to encode draws the failed tile and logs in dev, where it threw.
  Shorten the value.
- Prose decodes character references (`&amp;`, `&copy;`, `&#38;`) in text. Text that showed one
  literally on purpose writes it as code.

**Api, auth and database**

- An operation is defined with `query(config)` or `mutation(config)` from `virtual:slotform-operations`,
  which replaces `procedure(config)` from `virtual:slotform-procedure` (`virtual:stack-procedure`
  before the rename); the terminal `.query(fn)` or `.mutation(fn)` becomes `.run(fn)`, and a
  `.handler()` procedure is a `mutation(...)`. Move each route file's `procedure({ ... }).query` to
  `query({ ... }).run` and `.mutation` to `mutation({ ... }).run`; `sort` and `paginated` belong to a
  query, `writes` and `repeatable` to a mutation, and the wrong kind is a type error and a generation
  diagnostic. A query that `writes` is a mutation.
- An operation is served to the client or MCP only when it says so: add `expose: { client: true }`
  (and `{ mcp: true }` with a `summary`) to each one the app calls; an operation with none is
  internal to direct calls. An exposed query declares `.output()`. A mutation without `.output()` answers
  `null` on every adapter and to a direct call, so one whose caller reads a result declares it.
- A handler refuses with `throw refuse(message, { reason, issues })` from `@slotform/api/operation`,
  which replaces `ApiError`; `@slotform/api/error` is gone. A client call throws an `OutcomeError`
  (`outcomeOf(error)` reads the refusal), `isNotFound` is `isMissing`, and `x-slotform-not-found`
  is gone. `sort` outside the declared columns and a bad cursor refuse as `invalid`.
- `createProcedure`, `ProcedureFactory`, `ProcedureBuilder` and `ProcedureConfig` are
  `createOperations`, `OperationFactory`, `OperationBuilder` and `OperationConfig`;
  A plugin's `routes` hook receives `{ query, mutation }`. `routerSchema()` is gone:
  `.slotform/schema.ts` holds each exposed operation's descriptor.
- `auth.session` answers the session without its `token`, beside any field the app's
  `customSession` adds.
- `rbac` takes a non-empty action list. Fix an empty one; the type rejects it.
- A sort key outside `sorts` falls back to its table column, a cursor value is checked against its
  column type, and a bad cursor answers 400 instead of an empty page.
- An app with the `organization` option needs `sendInvitation` in its callback file. Generate and
  build pass without it, and the first request that builds Better Auth throws, naming the callback.
  Add the callback.
- Only `/api/auth` and `/api/auth/*` reach Better Auth. A consumer route under another `/api/auth…`
  prefix (`/api/authors`) is its own route now.
- An organization name with no letters and no slug is refused with `ORGANIZATION_SLUG_REQUIRED`,
  and a member's device key past 25 is deleted and refused.
- The seed is re-imported on every run, skips undefined columns and applies in one transaction with
  foreign keys on and `ON DELETE` actions in force. A seed that relied on a partial apply fails
  whole.
- `slotform db reset` refuses SQLite. A drop that stands behind a later custom or full-text migration
  is refused, and two full-text indexes with one name throw. Rename or reorder the migration.
- Removing the `db` plugin deletes the configured migrations directory, not a fixed one.
- `useAbility(organizationId, rules)` and `ability(organizationId, rules)` given the rules a
  procedure returned from `packAbility` answer an ability typed by the server's `defineAbility`
  actions and subjects. Delete the client's own spelling of them, fix the misspelt checks the types
  now refuse, and check a role grant on `useAbility(organizationId)` alone. A procedure whose
  `.output(schema)` holds the rules returns them unmarked: let the handler's return type carry them.

**Node, cloudflare, vite and the CLI**

- Services bind by position in the generated barrel (`src/server/services/index.ts`), so any file
  name binds. Run `slotform generate` and commit the rewritten barrel.
- A service's `start` and `ready` receive `jobContext()`, the app's job context; a service that
  opened its own database or called the app's procedures over HTTP writes through it instead. A
  node app with a single `tsconfig.json` adds `.slotform/worker.ts` and `.slotform/operations.ts` to its
  `include`, which `slotform init` writes, so `jobContext()` is typed where no route imports
  `virtual:slotform-operations`.
- A worker passed to `createNodeServer` or `startNodeServer` by hand, a test's fake worker among
  them, has the shape `NodeWorker`;
  `checkEnv` was optional and `jobContext` is new.
- `http.session` resolves through `AsyncLocalStorage`, not request identity: a session read on a
  second listener after the request is rebuilt now finds it.
- A socket `send` after `close()` throws. Guard it, or stop sending once the handle is closed.
- `SLOTFORM_DEV=0` honours `PORT` and `HOST`. The dev ready line matches only the main listener, so a
  script that waited on a further listener's line waits on the main port.
- `.dev.vars` sees every dotenv form (`KEY = x`, `export KEY=x`, `KEY: x`) when it decides whether
  `AUTH_SECRET` is set. Delete a duplicate line kept to work around the old scan.
- A `vars` that is not a table fails generate.
- `slotform dev` and `slotform build` fail without the app's own `vite`. Add it to the app's dependencies.
- `slotform remove` prunes only dependencies no remaining plugin declares; `slotform add` stops on a
  broken config instead of continuing. Global flags (`--config`, `--debug`, `-h`) pass through
  plugin commands.
- A font weight or metric holding `;`, `{` or `}` throws at build.
- `@slotform/screens/msw` re-exports only `HttpResponse`, `http` and `ws`. Import anything
  else from `msw` itself.
- The screens fixture answerer decodes a call's input through oRPC's codec and answers
  `BAD_REQUEST` for an input it cannot decode.
- The environment is handed down from each process entry. A server the consumer starts
  itself (a `slotform screens serve --entry` file, an embedding host) passes `env: process.env` to
  `startNodeServer` or `createNodeServer`, and a boot task reads its `env` argument. A Storybook
  `main.ts` passes `env: process.env` to `writeStorybookConfig`. A consumer's own plugin reads
  `ctx.env` in its command handlers and contributions, and passes the env to `startServer` as its
  last argument.

**Components**

- The sidebar is one tree: the plain places, then each group in `groups`' order, then the footer places. A plain place listed after a group's places now stands with the plain places (martechthings' Notes stands with Home and Projects).
- A place's `count` of `0` draws nothing. Drop the app's own zero checks (martechthings' `waiting`).
- The desktop sidebar hides in place of folding to a rail: hovering the window's start edge floats it over the page, and the place's Pane bar carries the act that shows it. On touch the places open in a drawer from the start edge.
- `planFrame`'s `enclosing` is required, and the cli css
  helpers' `label` is required.
- `Badge` takes `hit` in place of `underlined` plus `className`.
- An act's `blocked` may be a selection (`ability(...).at(...)`) in a Section's row `act` and `more`
  items, a band's `act`, a Table row's `act` and `more`, and every `empty.act`, as it already was in
  a Pane bar, a Section head and a Banner; a Table row's `act` and `more` may also be selections
  whole. Replace a per-screen `useAbility` hook that only fed one of these with the selection
  ([acts](../../plugins/react-ui/guide/acts.md#a-blocked-act-from-a-read)).
- Every act's `blocked` takes a selection, wherever the act stands: an `ActionBar`'s and a `Gate`'s
  acts, a `Sheet`'s or `ActSheet`'s `submit`, a `Form`'s `acts`, the `act` of a `Canvas`, an `Input`,
  a `Picker` and a switched group, `Rules`' `add`, a toast's `act`, an `ActionBar`'s `pending.act`,
  and a lone `Button`'s `blocked` prop; each act, or the whole act, may be a selection, and each
  paints or ends alone. Replace each `useAbility` hook a screen kept only to hand one of these a
  constant reason, and each act the screen left out or drew twice while the ability loaded, with the
  selection.

## After

- Run `slotform generate`, then the consumer's own `pnpm check` and its tests.
- Search the whole source for each name in the Renames table, since the compiler does not see
  them.
- Reopen the guides by their new names (`containers.md`, `shortfall.md`) wherever the consumer's
  own docs link to them.
- Boot the server once on a seeded database: the services barrel, the auth routes, the organization
  callbacks and the migrations checks only run there.
- Run the test run on the changed routes at 320 and 1920 dark; the unit tests do not draw.
- Verify the Expo build on a device before release: boot, sign-in, provider lifecycle, update handling, navigation, list windowing, chat, pickers, failed file selection, playback and screen-reader controls. Check that closing a sheet does not submit a form twice or discard a failed edit.
