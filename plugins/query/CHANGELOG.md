# @slotform/query

## 0.5.0

### Patch Changes

- c24520b: Use `screens({ stories: false })` to serve and drive the live app without generating stories or installing Storybook, Vitest or MSW. The default still includes stories.
  
  Query no longer installs the Slotform React and Vite plugins. Plain WebSocket clients no longer need UI Core. Setup includes UI Core for live reads when both Query and WS are configured.
  
  Adding or removing a plugin now compares the dependencies selected by each configuration, retaining dependencies imported by the app.
- Updated dependencies [c24520b]
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
  - @slotform/api@0.5.0
  - @slotform/cli@0.5.0
  - @slotform/vite@0.5.0
  - @slotform/react@0.5.0
  - @slotform/ui-core@0.5.0

## 0.4.0

### Minor Changes

- b2f1618: An ability keeps its type from server to client: `packAbility` returns `PackedRuleSet<Tuple>` and `useAbility`/`ability` given those rules return an ability typed by the server's `defineAbility`, so a misspelt action or subject is a type error. `PackedRules` is renamed `PackedRuleSet`.
- 4c3f6f1: Breaking: An act's command is `send: sent(api.x.y.mutation(), input)` or a local `onAct`, never both. A sent act reads its outcome: a refusal in the server's words, a decision owed, a result it could not show, a lost or unknown reply, or nothing applied, and offers Retry only where the act is known not to have run (a failure before the handler or a `limited` refusal) while it stands unchanged. A callback is never retried. Acts in a bar or menu carry a stable `key` (`BarAct`), and the filled act is the one marked `primary`, never the last: pending work and a failure follow the key when acts reorder or fold. New words: `actUnknown`, `actApplied` and `actDecision`. `kindOf(act)` takes no position.
- 69b973f: A mutation resolves once the active reads its writes meet have refetched, so an act's done toast lands on the screen it changed rather than before the refetch; a stream read it meets restarts without holding the act. `invalidateForWrites` returns that promise, `readsMeet` and `recordedWrites` replace `handleMutationSuccess`, and `InvalidatableQueryClient.invalidateQueries` returns a promise.
- be0da0b: Breaking: The app's client is `api`, from `createApi<AppRouter>(config)`: `api.x.y.query(input)` is a `Query` paged by the operation's declaration, `api.x.y.mutation()` a `Mutation`, `useQuery(query)` the state `{ data, status, error, refreshing }`, `useMutation(mutation)` the send, `useRefresh()` an explicit refresh. `Read`, `useRead`, `createApiQueryUtils`, `ProcedureCall` and the re-exported TanStack hooks are gone. The generated schema carries each operation's `reads`, `writes` and new query `lifetime` (`"observed"` answers are never preloaded, kept after their last observer or drawn stale); the `x-slotform-reads`/`x-slotform-writes` headers and `skipAutoInvalidation` are removed. Every send carries a submission id of its own. A mutation that may have applied refreshes what its writes meet within its scope id.
- 15c87cf: A query declared `stream: true` streams: its handler is an `async function*` that yields chunks and reads `signal`, each chunk projected by the policy and validated against `.output()`. The client's call resolves once the server opened the stream (every check before the handler passed) with an iterator of chunks, and `api.x.y.query(input, { onDone })` is a `StreamRead` of the chunks so far for a `Thread`'s `reply`. A stream is client-only: one exposed to MCP, paged or with a `lifetime` is a type error and a generation diagnostic. A direct `worker.call` and `slotform api call` collect the chunks into one result. Descriptors carry `stream`. A screens fixture for a stream returns its chunks, as an array or an async iterable. `streamRead` accepts `skipToken` and `meta`.
- 5ce28c9: Breaking: An act asks nothing and opens nothing. `confirm`, `sheet` and `close` are gone: the app asks with a component, and the act in it runs when it is pressed. The paths `sheets`, `react/sheets`, `react/confirm` and `secret` of `@slotform/ui-core` are gone, and `Pressing` of `@slotform/react-ui/lib/act`.
  
  Breaking: `@slotform/ui-core` holds only what the components, the plugins and the apps use. The schema-made form of `form`, the task, frame, window and options hooks, the option descriptors and the port's `start`, `submissionOf`, `carry`, `issues`, `schemaOf`, `may` and `warm` are gone. `words` no longer takes the words of the earlier forms and confirmations.
- 97dfcd8: `authorityMoved()` (`@slotform/query/caller`) retires every answer but the session when the caller stays the same while what it may read changes, as a caller change does.
- edbfe5a: Breaking: A stream read holds its latest chunks, at most 10,000 or 4 MiB, and draws those that arrive together at once. Its `onDone` takes nothing, and a `streamRead` `reducer` takes the chunks that arrived as a list. A stream that breaks off or misses a chunk continues after the last one read where its operation is `stream: "resumable"`, and is otherwise read again from its start; a `streamRead` `stream` takes `again`, called before it starts over. A first answer asked before a write or a live change reached what it reads is asked again.
- 38095d5: The client retires the previous caller: a new session id or an `unauthenticated` refusal cancels and resets every query but the session and drops pending mutations, a scope the caller lost (`noSuch(scope, at)`) resets that scope's answers, and a live socket closed `authority lost` reads the session again and reopens under the new caller.
- 93f123d: Breaking: Generated `SCHEMA` now carries client metadata and query inputs only. It omits mutation inputs, outputs, decisions, summaries, repeatability, selection links and exposure. Use discovery or a trusted worker adapter for full descriptors. Clients still accept full descriptors and send the same contract revision. Regenerate the server before client-only apps.
- 183e9d8: Breaking: A cursor carries only the last row's id: the next page reads that row again under the same `where`, so no order value leaves the server, and refuses as `stale` when the row left the list; the client then reads the list again from its first page. `encodeCursor(id)` and `decodeCursor(cursor) -> id` replace the value-carrying forms, and `paginate`'s `columns` may exclude order columns.
- 5ca4bf0: Init and add resolve required peers before loading plugins. Apps no longer need to install Better Auth, CASL, oRPC or entities for Slotform. Use `hashDeviceKey` from `@slotform/auth/runtime` for device key lookups. Screens uses the API plugin's transport when previewing operations.
- edbfe5a: Breaking: A destination's `key` names its whole origin, scheme and port included, so no two servers share a secure-store entry, and a production build refuses a server that is not `https`. `DestinationContext` tells `QueryProvider` which server the app talks to, and another server is another caller.
- 2cdeada: `notRun(error)` says that a failed mutation certainly did not run, and why: `unsent` (it never left the client) or `answered` (the server applied nothing). Its `again()` sends it once more, as the same submission where it was never sent and as a new one where the server already answered. It is undefined where the answer was lost. An act stopped because the server is out of reach now offers Retry, and a Retry after a proven failure is no longer answered as a duplicate.
- 8c87fcb: An app that imports `@tanstack/react-query` fails its lint: it reads and sends through Slotform, and types a loader's client as `ReturnType<typeof useRouterContext>`.
- b417231: A query may declare `lifetime: { maxAge }` (milliseconds): it is `observed`, and its answer is cleared once older than `maxAge` since its fetch, whether or not a refresh answered, and asked again while a view observes it. The descriptor carries `maxAge` (`null` when undeclared).
- edbfe5a: Breaking: A press is one submission. A write goes once under an id of its own, equal requests included, and nothing but a Retry the viewer presses, where it is known not to have run, sends that one again: a lost reply says it may have gone through and offers Check where `QueryProvider` has a `status`, and a frame's Retry asks only the reads that failed. `useMutation`'s `once` is gone. A caller's writes leave one at a time in order, an `urgent` one at once; one whose caller changed never leaves, and in flight it answers `CallerGone`. After one whose outcome is unknown, the writes that may write the same record are held, saying why with Discard (`words.actHeld`), until its status or a read settles it; unrelated and `urgent` ones leave. The mutation cache keeps no input. `useAttempt`, `Acting.attempt`, `createLanes` and `retireOnCallerChange` are gone (`useAct`, `useActs` and `acting.press(key)`), `Reason` takes `recover`, and every entry of a `more` menu carries a `key`: an act without one, or two sharing one, throws.
- 3117e30: `attemptOf(error)` no longer exposes `again`. Use `notRun(error)?.again()` only when the error proves the write did not run. Check and reconnect share proof for the original caller without keeping the write input in the queue. A submission status callback can return `undefined` to omit Check for an unsupported destination.
- b2f1618: Reads bind to TanStack Query directly: the read port no longer carries hooks, and ui-core calls `useQueries`, `useInfiniteQuery` and `useMutation` itself (`@tanstack/react-query` is an optional peer of ui-core).
- d0a2ccb: An operation names the records it reads or writes: `records: { project: "id" }` maps an entity of `reads` or `writes` to the input field holding the record's id. A change that names a record refreshes that record's queries and every query of the entity as a whole (lists keep gaining a record their filter now matches), and leaves the queries of the entity's other records. The descriptor carries `records` (`{}` when none), so a hand-written descriptor adds it. `invalidateForWrites` takes the records a live change names. A `records` entity outside `reads`/`writes`, or a field outside the input, is a generation diagnostic.
- bca8995: `refusal` reads the message of every 4xx the server wrote, 401, 403, 404 and 429 included, so a member sees why an act was refused. Slotform's own refusals read "Your role cannot do this" and "Sign in again to go on".
- 08e7243: `hold()` (`@slotform/query/preload`) starts a route's reads as `preload()` does and settles once each answered or failed, so a loader can wait for a route's head without reaching TanStack. `useOnline()` reads whether the network is reachable now through the read port, so an offline banner needs no `onlineManager`.
- 0de9273: A scope travels through context, never a global registration. `ScopeBoundary` supplies its ids to the tree under it, and `useScoped(api)` from `@slotform/query/tanstack-query` is `api` bound to them: sibling boundaries never share a scope, and a mutation sends the scope it was made under, never the one standing at submit. The bare `api` fills no scope, so a scoped call on it outside `useScoped` names its id or throws. `registerScope`, `releaseScope` and `registeredScope` are removed; `useScopeIds` from `@slotform/ui-core/react/scope` reads the boundary's ids.
- 5c3f641: Breaking: Derived data is `select()`: a selection's `.at(fn)` is `.select(fn)` (`api.x.get.query({ id }).select((x) => x.name)`), and `combine([a, b], fn)` is `select([a, b], fn)` from `@slotform/ui-core/read`.
- ecacf97: Breaking: "Select all" picks what the server counted. `Table`'s `choose` takes `all`, the selection read of the mutation the acts send, and `revision`, a row's revision; a `Picked` is `{ ids, revisions? }` or `{ query, except, snapshot, count }`, `selectionOf(picked)` is what the mutation takes and `pickedCount(picked)` its size. Without `all` the head tick picks the rows loaded, and a pick whose query is no longer the read's is cleared. `ActionBar`'s `chosen.of` is left out until the server has counted. `chosenWhere` is gone.
- 47a1fa6: Breaking: A send's state is a read: `useMutation(mutation, how)` is the send and `sent`, the latest send as a `Selection` that waits while it is in flight, fails with its refusal and answers its result, drawn by any view or observed with `useQuery`, whose Try again sends the latest input again. `how.key` follows the sends made under one key, and `how.once` sends a mutation that takes no input once for each key. The port's `useSend` takes `how` and returns the send with `sent`; reads gain the `send` kind, which the binding answers from the mutation cache. A hook's send goes through the port's `send`, so one submission id covers a repeated input across acts and hooks.
- 26ca865: One app can speak to several installations of its server at once. `createApi` and `createWsClient` take `installation`, a name for the one they reach: it is part of every query's key, so two installations never share an answer, and each keeps its own caller, write queue and reach. A write refreshes only what was read from the installation it was made on, a session that ends clears only that one's answers, and a lost connection holds only its writes. `callerLost` and `authorityMoved` take the name, and `onCallerChange` passes it.
  
  `invalidateForWrites(client, change)` takes the change as one object, `{ writes, records, scope, installation }`. A read or a change whose scope id is not known meets every id of that scope. `scoped(api, ids)` lets a mutation whose scope is not among the ids pass, as it did a query. A `SubmissionStatus` is given where the submission was sent. `fetchNext` (`@slotform/query/read`) loads a pages read's next page outside its hook.
- 214fe47: Use `useForm` from `@slotform/ui-core/react/form` to bind a typed draft to existing controls and acts. UI Core uses `@tanstack/react-form@1.33.6` for ordinary values and validation. Put credentials in `privateValues` to keep them out of the form library. Pass a refused field's `focus` to its enclosing `EditRow` to reveal it.
  
  **Breaking for custom bindings:** implement `ReadPort.issues(error)` to return refusal issues in order and `ReadPort.heldBy()` to capture the current act's held-write listener. Apps using the supplied Query provider only need to upgrade the packages together.
- edbfe5a: `QueryProvider`'s `status` answers a read, `(submission) => Selection<Outcome | undefined>`, asked afresh each time. A web app's `src/app/submission-status.ts` (a default `SubmissionStatus`) is handed to the generated provider, so an act whose outcome is unknown offers Check there.
- 2ee3c47: A window read keeps the pages a collection showed from its start apart from the pages a scroller evicts, ties each page to the answer it was asked of, and restarts when a page disagrees with the pages loaded; `paginateWindow` counts distinct ids and reads rows only among the ids the filter still matches.

### Patch Changes

- 53d3341: A read asked from an act (`port.ask`) is asked again when the cache drops it on the way, as it does when the reader's rights change. Before, the act failed with a cancelled read.
- b478245: A query whose refresh is refused as `forbidden` keeps no answer, as one refused as `unauthenticated`.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- c427935: When an expired query fails to refresh, the read reports the error without an unhandled promise rejection.
- 26ca865: A pages read observed only through `useQuery`, or under a selection over several reads, now loads as pages. It answered with no rows unless a collection drew it as well.
- 237aee0: A windowed query whose lifetime is `observed` keeps no previous answer when its input changes. A window refresh reloads its pages two at a time. A query retries once only a failure that may pass (no answer, `limited`, `failed`), never a refusal.
- 2cdeada: A windowed read whose filter or sort changes shows no rows until its own arrive, instead of the previous scope's. A change of page size alone keeps the rows on screen.
- c427935: An authority recheck cancels any older session fetch first. The session operation checks the session store even when the client asks to use the cookie cache.
- c427935: Cancelling a stream during admission prevents its handler from running. Cancellation also stops further frames. Stream reads count UTF-8 bytes and retain only the latest whole chunks within both limits, even when one chunk exceeds the byte limit.
- c427935: A refreshed read no longer releases writes waiting on a submission whose outcome is unknown. The submission record must prove the outcome, including the revision for a successful versioned write. Unrelated writes continue.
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
- Updated dependencies [39fdd72]
- Updated dependencies [0959b91]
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
- Updated dependencies [a09ad99]
- Updated dependencies [38fa36a]
- Updated dependencies [b59e318]
- Updated dependencies [b5ff39d]
- Updated dependencies [b417231]
- Updated dependencies [edbfe5a]
- Updated dependencies [84b891e]
- Updated dependencies [edbfe5a]
- Updated dependencies [7079a70]
- Updated dependencies [b3f33e8]
- Updated dependencies [214fe47]
- Updated dependencies [0e05371]
- Updated dependencies [aeb5300]
- Updated dependencies [39728f2]
- Updated dependencies [c427935]
- Updated dependencies [e08f672]
- Updated dependencies [5040bdf]
- Updated dependencies [edbfe5a]
- Updated dependencies [0e05371]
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
- Updated dependencies [0de9273]
- Updated dependencies [5c3f641]
- Updated dependencies [ecacf97]
- Updated dependencies [47a1fa6]
- Updated dependencies [26ca865]
- Updated dependencies [214fe47]
- Updated dependencies [cfa0527]
- Updated dependencies [927ab9b]
- Updated dependencies [0ab5fba]
- Updated dependencies [c427935]
- Updated dependencies [75490d9]
- Updated dependencies [edbfe5a]
- Updated dependencies [b478245]
- Updated dependencies [2ee3c47]
- Updated dependencies [cf7975e]
- Updated dependencies [e539d35]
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
  - @slotform/react@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
  - @slotform/api@0.2.0
  - @slotform/vite@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/react@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/api@0.1.1
  - @slotform/react@0.1.1
  - @slotform/vite@0.1.1
