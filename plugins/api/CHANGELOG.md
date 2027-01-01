# @slotform/api

## 0.5.0

### Minor Changes

- c24520b: Import `paginate`, `paginateWindow`, `ordersOf`, `sqlMembers` and their SQL options and column types from `@slotform/db/queries`. The API no longer requires Drizzle. Keep importing the cursor codec, result types and generic selection helpers from their existing API paths. Database configuration, migration files and wire formats are unchanged.
- c24520b: MCP is opt-in. Add `mcp()` from `@slotform/mcp` alongside `api()`, and import `defineMcp` from `@slotform/mcp/server` in `src/worker/mcp.ts` instead of `@slotform/api/mcp`. Operation exposure, policy and delegated calls are unchanged. Only the MCP plugin installs the MCP server SDK.

### Patch Changes

- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
  - @slotform/cli@0.5.0

## 0.4.0

### Minor Changes

- b2f1618: An ability keeps its type from server to client: `packAbility` returns `PackedRuleSet<Tuple>` and `useAbility`/`ability` given those rules return an ability typed by the server's `defineAbility`, so a misspelt action or subject is a type error. `PackedRules` is renamed `PackedRuleSet`.
- 69b973f: A mutation resolves once the active reads its writes meet have refetched, so an act's done toast lands on the screen it changed rather than before the refetch; a stream read it meets restarts without holding the act. `invalidateForWrites` returns that promise, `readsMeet` and `recordedWrites` replace `handleMutationSuccess`, and `InvalidatableQueryClient.invalidateQueries` returns a promise.
- cb9e289: Breaking: a plugin can add an adapter to expose operations to, by declaring its name and options on `Adapters` of `@slotform/api/operation`. `expose` is typed by it, so a wrong option, a misspelled one or an unknown adapter is a type error. The worker's `exposed(adapter)` describes every operation exposed to one adapter and replaces `_schema`, and `callAs(adapter, name, input, { identity, submission, revision, env })` runs one as that adapter, with the refusals every other call has. A descriptor's `expose` holds only the options of the adapter that reads it.
- be0da0b: Breaking: The app's client is `api`, from `createApi<AppRouter>(config)`: `api.x.y.query(input)` is a `Query` paged by the operation's declaration, `api.x.y.mutation()` a `Mutation`, `useQuery(query)` the state `{ data, status, error, refreshing }`, `useMutation(mutation)` the send, `useRefresh()` an explicit refresh. `Read`, `useRead`, `createApiQueryUtils`, `ProcedureCall` and the re-exported TanStack hooks are gone. The generated schema carries each operation's `reads`, `writes` and new query `lifetime` (`"observed"` answers are never preloaded, kept after their last observer or drawn stale); the `x-slotform-reads`/`x-slotform-writes` headers and `skipAutoInvalidation` are removed. Every send carries a submission id of its own. A mutation that may have applied refreshes what its writes meet within its scope id.
- 15c87cf: A query declared `stream: true` streams: its handler is an `async function*` that yields chunks and reads `signal`, each chunk projected by the policy and validated against `.output()`. The client's call resolves once the server opened the stream (every check before the handler passed) with an iterator of chunks, and `api.x.y.query(input, { onDone })` is a `StreamRead` of the chunks so far for a `Thread`'s `reply`. A stream is client-only: one exposed to MCP, paged or with a `lifetime` is a type error and a generation diagnostic. A direct `worker.call` and `slotform api call` collect the chunks into one result. Descriptors carry `stream`. A screens fixture for a stream returns its chunks, as an array or an async iterable. `streamRead` accepts `skipToken` and `meta`.
- 39fdd72: Breaking: The caller's credential kind (`browser`, `device`, `delegated`, `public`, `development`) is `context.credential`, established once per listener and request; `auth: true` reads identity from it alone and `_caller` is gone. Lost authority is one `AuthorityLoss` event on `AUTHORITY_LOST_CHANNEL` (replacing `session-ended`), and the Node hub's `ws.retire(loss)` replaces `ws.closeSession(id)`; the hub re-reads authority before each join and sends nothing past expiry. Device and connected-app management needs a browser credential. An auth refusal carries its field errors as issues.
- ee8a297: Breaking: Auth's delivery callbacks are required by the methods that use them (`sendOTP` by `emailOtp`, `sendMagicLink` by `magicLink`, `sendInvitation` by `organization`) and no longer scaffolded: the throwing `src/worker/plugins/auth.ts` template and its marker scan are gone, and a plugin's callbacks file is never generated. A missing delivery writes to the console under `SLOTFORM_DEV=1`; anywhere else the server refuses to start, naming each callback and its method. A runtime plugin reports what it lacks through `readiness()`, and the worker export carries the aggregate as `readiness()`; the start refusal reads "the server is not ready". `slotform deploy` reads that readiness from the built worker (`api.slots.builtWorkerReadiness`, which Cloudflare provides by building with `wrangler deploy --dry-run` and running the bundle locally) and refuses before deploying.
- 38095d5: The client retires the previous caller: a new session id or an `unauthenticated` refusal cancels and resets every query but the session and drops pending mutations, a scope the caller lost (`noSuch(scope, at)`) resets that scope's answers, and a live socket closed `authority lost` reads the session again and reopens under the new caller.
- 93f123d: Breaking: Generated `SCHEMA` now carries client metadata and query inputs only. It omits mutation inputs, outputs, decisions, summaries, repeatability, selection links and exposure. Use discovery or a trusted worker adapter for full descriptors. Clients still accept full descriptors and send the same contract revision. Regenerate the server before client-only apps.
- 183e9d8: Breaking: A cursor carries only the last row's id: the next page reads that row again under the same `where`, so no order value leaves the server, and refuses as `stale` when the row left the list; the client then reads the list again from its first page. `encodeCursor(id)` and `decodeCursor(cursor) -> id` replace the value-carrying forms, and `paginate`'s `columns` may exclude order columns.
- 5ca4bf0: Init and add resolve required peers before loading plugins. Apps no longer need to install Better Auth, CASL, oRPC or entities for Slotform. Use `hashDeviceKey` from `@slotform/auth/runtime` for device key lookups. Screens uses the API plugin's transport when previewing operations.
- c44be9b: Breaking: A policy's `discover` is asked once for all the operations a caller may see: it takes `operations` and answers the names of those the caller may know, as a `ReadonlySet<string>`, where it took one `operation` and answered a boolean. Listing operations asks the application's store one question and not one for each. A failure in it fails the listing, where it left the operation out.
- 3c2df99: A procedure with a `scope` or `paginated` takes a discriminated union of objects as its input.
- 7b547a3: `invalidateForWrites` keeps a query's fetch already in flight and refetches it once after, however many changes meet it meanwhile, instead of cancelling and restarting it on each change. A burst of live changes (a running conversation) no longer starves a read, nor holds open a mutation whose refresh met the same reads, so a send settles once its own refetch lands. `InvalidatableQueryClient` gains `refetchQueries` and `getQueryCache`, and `InvalidatableQuery` its `state.fetchStatus`, which TanStack's `QueryClient` already has.
- c9b1cf3: A mutation whose request got no answer throws an `OutcomeError` with the outcome `unknown` (its `cause` is the network's error), where it threw the network's error itself. A switch, a picker, an edit or a callback that sends one now says it may have gone through, as a sent act does.
- 8ed1667: An app serves its MCP tools to a caller it established itself: `worker.mcp(request, { env, identity })`, or `ctx.mcp(request, identity)` in a Node service, runs them as a delegated identity with the same discovery, projection and refusals as every other adapter. `src/worker/mcp.ts` no longer needs `auth({ mcp: true })`; with it, the worker also answers `POST /mcp` for OAuth-connected clients. `delegated(identity)` and `Identity` are exported from `@slotform/api/runtime` for a direct call as that caller.
- 82eb91d: `POST /mcp` takes a device key: with `devices: true` and `src/worker/mcp.ts`, an MCP client sends `Authorization: Bearer <key>` and its calls run as that device. `mcp: true` is needed only for clients that sign in through the browser.
- f34ef25: `defineMcp({ tools })` serves tools defined at run time beside the operations on the one MCP endpoint: `list(context)` names the tools the caller may see and `call(context, name, input)` answers with an outcome. An operation's name always reaches the operation.
- bfffcc2: Breaking: `defineMcp` returns the app's MCP server instead of the definition it was given, so an app without `src/worker/mcp.ts` bundles no MCP library, 0.8 MB less. `src/worker/mcp.ts` must default-export what `defineMcp` returns.
- d1aaa38: `auth({ mcp: true })` works without `organization`: a grant then acts for the person who gave it, and its `organizationId` is null. An ended grant is published without an organization.
- a09ad99: Breaking: The phone talks to a destination, one server and everything kept for it. `@slotform/expo/client` exports `createDestinations(origin)`: each destination has its `fetch` (stamps the build headers, refuses to send once the app has left the server, and rejects an answer that lands after a switch with `DestinationLeft`), a storage-safe `key`, `updateRequired` set by the server's `426` and kept per server, and a `signal`. The generated entry mounts `DestinationRoot` outermost, so a switch remounts providers, caches and screens. `createVersionGatedFetch` and `onUpdateRequired` are gone.
  
  `.slotform/native.ts` is generated from the configured RPC prefix and the target's dev origin: `destinations`, `rpcUrl(destination)`, `scheme` and `authStoragePrefix(destination)`; the `src/lib/api.ts` starter exports `apiFor(destination)`.
  
  The version floor is the serving API's: `api({ minNativeBuild })` walls the RPC endpoint on Node and Workers alike, from `@slotform/api/version-gate`. `expo({ minNativeBuild })`, `@slotform/expo/version-gate` and the `VERSION_GATE_METRICS` Analytics Engine binding are removed, and `@slotform/expo` no longer depends on `@slotform/cloudflare`.
  
  The app's identity is `app.json`, written once at init: name, slug, scheme, bundle identifier and package no longer follow `app.name` or `app.domain` after that. `expo({ scheme })` and `expo({ appStoreId })` are removed: set `expo.scheme` and `ios.appStoreUrl` in `app.json`.
  
  `@slotform/auth/expo`'s `createAuthClient` takes a fixed `baseURL` and an optional `fetch`; build one per destination with its own `storagePrefix`, so one server's session is never sent to another.
  
  The most recently created API client is the registered one, so `useAbility` follows a switch.
- 38fa36a: The phone's API client sends its session: the `src/lib/api.ts` starter's `apiFor(destination, session)` takes the destination's auth client and sends `getCookie()` as the `Cookie` header with `credentials: "omit"`, as Better Auth's Expo client requires. `.slotform/native.ts` re-exports `AppRouter` from the server the app is typed by (`.slotform/worker`, or `.slotform/server` under `api({ server })`, named by the new `api.slots.routerTypes`), and the starter imports it from there.
- b417231: A query may declare `lifetime: { maxAge }` (milliseconds): it is `observed`, and its answer is cleared once older than `maxAge` since its fetch, whether or not a refresh answered, and asked again while a view observes it. The descriptor carries `maxAge` (`null` when undeclared).
- 7079a70: Breaking: An operation is defined once with `query(config)` or `mutation(config)` from `virtual:slotform-operations` (was `procedure(config)` from `virtual:slotform-procedure`), then `.input()`, `.output()`, a mutation's `.decision()` and `.run(handler)` (was `.query(handler)` or `.mutation(handler)`). One executor runs it on the client, MCP, the CLI and direct calls, answering a typed outcome. An exposed query declares its output; a mutation without one answers `null` everywhere. A plugin's `routes(operations)` receives `{ query, mutation }`. Auth declares the output of every query and of the mutations a caller reads: the session answers without its token, beside any field a custom session adds.
- 0e05371: A runtime plugin answers requests through `serve: { paths, fetch }` in place of `fetch`: its paths are declared, an overlap with another plugin or the app's operations stops the start, and the app's `useAfterContext` middleware runs before it. The plugin contributes each path to `api.slots.routePrefixes`, which sends it to the worker.
- 39728f2: A policy's `authorize` may answer a mutation with `decide(value)`, its own next step (an approval to ask for), validated against the policy's `decision` schema, which every mutation's description and MCP output schema carry. `callByName` on the worker and `call` on a node service run an operation by its dotted name through the same policy.
- 5040bdf: Breaking: An app defines operations at run time with `src/worker/provided.ts`, which default-exports `defineProvided({ operations })`: each is a `query(...)` or `mutation(...)` and runs through the executor's one pipeline (discovery, input validation, steps, authorization, the handler, projection and result validation) on MCP and direct calls. `defineMcp`'s `tools` provider, `McpProvider` and `McpProvidedTool` are removed; serve run-time tools as provided operations exposed to MCP.
- 0e05371: A query's handler gets a database it cannot write with: `insert`, `update`, `delete`, `run` and `transaction` throw. A runtime plugin gives its own read-only part of the context through `reading`.
- e9a25ec: Readiness is read at `slotform build`, which `slotform deploy` runs first, instead of as a deploy check: the build stops with `WORKER_NOT_READY` naming each missing delivery callback. Node provides `api.slots.builtWorkerReadiness` too: it bundles the worker with the server bundle's settings and runs it in a child process, so a Node app is refused at build, not only at start.
- d0a2ccb: An operation names the records it reads or writes: `records: { project: "id" }` maps an entity of `reads` or `writes` to the input field holding the record's id. A change that names a record refreshes that record's queries and every query of the entity as a whole (lists keep gaining a record their filter now matches), and leaves the queries of the entity's other records. The descriptor carries `records` (`{}` when none), so a hand-written descriptor adds it. `invalidateForWrites` takes the records a live change names. A `records` entity outside `reads`/`writes`, or a field outside the input, is a generation diagnostic.
- bca8995: `refusal` reads the message of every 4xx the server wrote, 401, 403, 404 and 429 included, so a member sees why an act was refused. Slotform's own refusals read "Your role cannot do this" and "Sign in again to go on".
- 26ca865: One app can speak to several installations of its server at once. `createApi` and `createWsClient` take `installation`, a name for the one they reach: it is part of every query's key, so two installations never share an answer, and each keeps its own caller, write queue and reach. A write refreshes only what was read from the installation it was made on, a session that ends clears only that one's answers, and a lost connection holds only its writes. `callerLost` and `authorityMoved` take the name, and `onCallerChange` passes it.
  
  `invalidateForWrites(client, change)` takes the change as one object, `{ writes, records, scope, installation }`. A read or a change whose scope id is not known meets every id of that scope. `scoped(api, ids)` lets a mutation whose scope is not among the ids pass, as it did a query. A `SubmissionStatus` is given where the submission was sent. `fetchNext` (`@slotform/query/read`) loads a pages read's next page outside its hook.
- edbfe5a: Breaking: The revision a versioned mutation answers is the one its own write produced. A mutation declaring `revisionField` returns `committed(result, revision)` (from its handler's options, or `@slotform/api/operation`) or its declared decision; a bare result is a type error, and the field must be a required string. The policy's `revision` reader is gone, and the executor no longer reads the target before or after the handler: the handler writes on the revision read and refuses as `conflict`.
  
  Breaking: An operation's contract revision covers its input, result, decision (the policy's too), scope, paging and what it writes, so a change to any refuses an old client as `stale`. `settles` is gone. `operation.revision` reaches the policy, `worker.call` and `worker.callByName` take the `revision` a stored call was made against, an MCP tool lists it in `_meta["slotform/revision"]`, and an operation defined at run time that changes while a call is admitted refuses it.
  
  Breaking: An exposed input, result or decision with a part JSON Schema cannot carry fails generation, naming the operation and the path; a result ending in `.transform()` was widened to anything before. A `date-time` string standing for a `z.date()` is read as a `Date` on every adapter, inside records, tuples and intersections too. An operation without `.input()` hands its handler no input.
  
  Breaking: "Select all" is reviewed for one named mutation. A query declaring `selects: "tasks.archive"` answers `{ count, snapshot }` over the members its handler returns; `Selector` is `{ ids } | { query, except, snapshot }`, and `versionedSelector()` takes `{ ids, revisions }`. `chosen` is a mutation handler's option, which refuses a selection that changed or was reviewed over fifteen minutes ago as `conflict` before any write, an id out of reach included; `sqlMembers` takes `revision` and answers `unchanged(chosen)`, the condition of a write over every member or none, and `eachMember`'s `act` takes the member. A window answer no longer carries `membership`, and `@slotform/api/lib/membership` is gone.
  
  `paginate`, `paginateWindow` and `sqlMembers` serve PostgreSQL as well as SQLite and D1, by the dialect of the column they are given. A cursor continues past a row's stored values, so a `bigint` beyond JavaScript's integers and a timestamp's microseconds keep their place. A window over a join that repeats a row pages it once, at its first place.
  
  Breaking: A stream's frames are `StreamFrame`: `opened`, numbered `chunk`s of one run, then `ended`, or the refusal or failure that stopped it. A client's iterator yields `{ run, at, chunk }`, each once and in order, and throws a `StreamBrokenError` where chunks are missing or the connection ended early, which used to read as the end. `stream: "resumable"` declares a handler that continues a run after the position in `context.resume`; any other answers `unresumable`.
  
  A call the endpoint turned away before any operation ran (a rate limit, an operation it does not serve, a native build below the floor) is an ordinary refusal to the client, where a mutation read as `unknown`. `callOperation` answers the revision a mutation produced and takes the `submission` it is sent under.

### Patch Changes

- e908963: `api()` owns a worker from the moment it is configured, answering no operation until the first route file; only a client of another app's server (`api({ server })`) owns none. `init --plugins cloudflare,api` and an app that adds `node` before any route now generate and type-check. Cloudflare's refusal of an empty target names the client case.
- 0959b91: A Worker whose only work is `src/worker/queue.ts` or `scheduled.ts` builds without a route; `policy.ts` and `provided.ts` still need operations. On Node, a client with no worker or service is served as a static host.
- e8dbdf6: Breaking: `slotform deploy --env <name>` deploys a named environment and `--yes` approves the plan without a terminal. A deploy step's `run(target)` receives the `DeployTarget`, and a deploy check is now `{ plugin, review(target) }`: `review` throws to refuse before any step runs or returns a `DeployPlan` to show (the unused `action` is gone). Cloudflare refuses an environment the root `wrangler.toml` does not declare; db reviews the seed against that environment's D1 and applies migrations and the seed there instead of refusing `--env`.
- 5710a2e: `slotform dev` starts in an app with both `api()` and `expo()`: the API's route watcher and the phone's route watcher no longer share the name `routes`, which stopped every such dev session at once.
- 14b1e70: `slotform dev` generates again when an operation, a service, a web route or a phone route is added or removed, and applies a saved schema to the local database: no watcher on a folder had attached. A `WatcherSpec` is a `name`, a `path` from the app's root, which may not exist yet, and an optional `onEdit`; `paths`, `ignore`, `debounce` and `handler` are gone. A web route file added while the dev server runs is served without a restart.
- 909560c: Discovery identifies the caller once per listing instead of once per operation, so listing a catalog with a device key spends one of the key's requests rather than one per operation.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- b5ff39d: On node, `context.env` is typed from the declared `env` vars (each a required string), the facts the worker asserts before serving, instead of `unknown`.
- c427935: Preview fixtures preserve refusal reasons and field issues, including in streams. A conflict no longer looks like a retryable failure.
- 74f63dc: Listing a server's operations at an address it does not answer says which addresses it does, and a build with no migrations says to run `slotform db generate`.
- c427935: Cancelling a stream during admission prevents its handler from running. Cancellation also stops further frames. Stream reads count UTF-8 bytes and retain only the latest whole chunks within both limits, even when one chunk exceeds the byte limit.
- b478245: `versionGate` refuses a native request whose build number is missing or unreadable.
- 2ee3c47: A window read keeps the pages a collection showed from its start apart from the pages a scroller evicts, ties each page to the answer it was asked of, and restarts when a page disagrees with the pages loaded; `paginateWindow` counts distinct ids and reads rows only among the ids the filter still matches.
- Updated dependencies [2cdeada]
- Updated dependencies [6bdf021]
- Updated dependencies [1518066]
- Updated dependencies [59b3a32]
- Updated dependencies [ee8a297]
- Updated dependencies [dd2fe18]
- Updated dependencies [69f3abe]
- Updated dependencies [edbfe5a]
- Updated dependencies [b5ca1c8]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [e8dbdf6]
- Updated dependencies [fdc6c26]
- Updated dependencies [de1ec28]
- Updated dependencies [248824f]
- Updated dependencies [14b1e70]
- Updated dependencies [e221afb]
- Updated dependencies [6b06a7b]
- Updated dependencies [0fce386]
- Updated dependencies [ffd8de0]
- Updated dependencies [926b09d]
- Updated dependencies [74a89cd]
- Updated dependencies [3480868]
- Updated dependencies [9bc9aae]
- Updated dependencies [ce7b137]
- Updated dependencies [edbfe5a]
- Updated dependencies [4c84265]
- Updated dependencies [edbfe5a]
- Updated dependencies [7079a70]
- Updated dependencies [b3f33e8]
- Updated dependencies [0e05371]
- Updated dependencies [e08f672]
- Updated dependencies [0e05371]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [cfa0527]
- Updated dependencies [927ab9b]
- Updated dependencies [cf7975e]
- Updated dependencies [e539d35]
  - @slotform/cli@0.4.0

## 0.3.0

### Patch Changes

- @slotform/cli@0.3.0

## 0.2.0

### Patch Changes

- e0e62c3: `.slotform/schema.ts` is written in every app but a client-only one, an empty record where the app has no worker, so a phone app with no routes bundles; Vite's schema stub goes. Vite plugins are named `slotform:`. The optimizer follows a workspace-linked package instead of including it, so its React context is one copy.
- Updated dependencies [e0e62c3]
  - @slotform/cli@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
