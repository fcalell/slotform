# @slotform/node

## 0.5.0

### Minor Changes

- c24520b: WebSocket channels are opt-in. Add `ws()` from `@slotform/ws` beside `node()`, move `bounds.frame` to `ws({ frame })`, and get the hub with `sockets(http)` from `@slotform/ws/server`. Manual servers pass `upgrade: socketUpgrade()` to `serveHttp`. Import channel definitions from `@slotform/ws/protocol` and fixture controls from `@slotform/ws/serve`.
  
  Use `createWsClient` from `@slotform/ws/client` without Query. For reactive reads, import `createLiveClient` and `channelRead` from `@slotform/ws/live`. The route and wire format are unchanged.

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

- 39fdd72: Breaking: The caller's credential kind (`browser`, `device`, `delegated`, `public`, `development`) is `context.credential`, established once per listener and request; `auth: true` reads identity from it alone and `_caller` is gone. Lost authority is one `AuthorityLoss` event on `AUTHORITY_LOST_CHANNEL` (replacing `session-ended`), and the Node hub's `ws.retire(loss)` replaces `ws.closeSession(id)`; the hub re-reads authority before each join and sends nothing past expiry. Device and connected-app management needs a browser credential. An auth refusal carries its field errors as issues.
- 38095d5: The client retires the previous caller: a new session id or an `unauthenticated` refusal cancels and resets every query but the session and drops pending mutations, a scope the caller lost (`noSuch(scope, at)`) resets that scope's answers, and a live socket closed `authority lost` reads the session again and reopens under the new caller.
- db1c7c2: A channel takes `admit(conn)`, the application's decision on a join: a connection it refuses stays outside, receives nothing and has its messages on the channel dropped. A message from a connection that has not joined a channel is now dropped on every channel.
- 1b0db6f: A channel's `receives(conn)` decides each frame a joined connection would get, before it is sent: false sends nothing and leaves the connection outside the channel, so a revoked or narrowed authority stops delivery on the next frame rather than at the next join.
- c46c352: Auth reaches Cloudflare, React and Screens, Cloudflare reaches Vite and Screens, and Node reaches Vite and Screens through `slotsOf` references, and those packages (with Node's Query, which only `@slotform/node/client` and `/live` use) are optional peers: an app installs them only when it configures them. Screens keeps Query: its settle check reads Query's stream marker.
- 8ed1667: An app serves its MCP tools to a caller it established itself: `worker.mcp(request, { env, identity })`, or `ctx.mcp(request, identity)` in a Node service, runs them as a delegated identity with the same discovery, projection and refusals as every other adapter. `src/worker/mcp.ts` no longer needs `auth({ mcp: true })`; with it, the worker also answers `POST /mcp` for OAuth-connected clients. `delegated(identity)` and `Identity` are exported from `@slotform/api/runtime` for a direct call as that caller.
- d1aaa38: `auth({ mcp: true })` works without `organization`: a grant then acts for the person who gave it, and its `organizationId` is null. An ended grant is published without an organization.
- ac95d78: The Node server lets a browser keep a file under `/assets/` for a year, checks every other file each time, and answers 404 for an asset that is gone, where it sent the page. The page an upgrade replaced no longer lingers in a browser's cache.
- b5ff39d: On node, `context.env` is typed from the declared `env` vars (each a required string), the facts the worker asserts before serving, instead of `unknown`.
- edbfe5a: A Node app runs on PostgreSQL 16 or later: `db({ dialect: "postgres", urlVar: "DATABASE_URL" })`, with its own types from `@slotform/db/orm/postgres`, the auth tables from `@slotform/auth/schema/postgres`, one bounded pool per process, read-only transactions behind a query's `context.db`, every `slotform db` command, and the seeded server on a scratch database. The server checks the applied migrations at boot and never applies them: `slotform db apply` or `applyPostgresMigrations` does, as the role that owns the schema.
  
  Breaking: under `node()`, `db()` names its `dialect` (`db({ dialect: "sqlite", path })`), and `pg` is the app's own dependency. `scopesOf` is no longer exported from `@slotform/auth/schema/oauth`. A scope's `table` is `null` for the organization.
  
  The device limit and an organization's last owner are decided inside the write, on every database, so calls at once on several servers admit one. A held WebSocket reads its credentials again every 30 seconds and closes when access ended on another server. On Workers, a client that leaves a stream aborts the handler's `signal`.
- c6e0a65: `node({ bounds: { streamed: ["/rpc/files"] } })` names the paths whose raw route reads its body as it arrives and bounds it there, so a large upload is never held in memory. Every other path keeps `bounds.body`.
- 42e75c3: Breaking: `node({ listen: false })` runs the services and boot tasks with no HTTP server, listener or socket, in `slotform dev` and in the build, and an option that needs a port is then a type error. Standard output is left to the app. A service gets `exposed` and `callAs` beside `call`. `runNodeServer` and `startNodeServer` take what listens as `http: serveHttp({ … })`, and leaving it out opens no port. The slots `serverPort`, `serverHost`, `serverListeners` and `serverBounds` are now `serverListen`, null for no port, and `serverDrain`. A server also stops in order when nothing is left to keep it alive, and says `slotform node: ready` once it admits work. The names of bundled threads no longer depend on the folder the app is built in.
- b4b8846: A stop drains within one bound. A service sets it at run time with `ctx.drain(() => ms)` (the longest a service sets replaces `bounds.drain`), the running requests get up to it, and each release is called with `left`, the milliseconds that remain of it, so a release that drains work never adds a second wait. `Release` is `(left: number) => void | Promise<void>`.
- 7079a70: Breaking: An operation is defined once with `query(config)` or `mutation(config)` from `virtual:slotform-operations` (was `procedure(config)` from `virtual:slotform-procedure`), then `.input()`, `.output()`, a mutation's `.decision()` and `.run(handler)` (was `.query(handler)` or `.mutation(handler)`). One executor runs it on the client, MCP, the CLI and direct calls, answering a typed outcome. An exposed query declares its output; a mutation without one answers `null` everywhere. A plugin's `routes(operations)` receives `{ query, mutation }`. Auth declares the output of every query and of the mutations a caller reads: the session answers without its token, beside any field a custom session adds.
- 39728f2: A policy's `authorize` may answer a mutation with `decide(value)`, its own next step (an approval to ask for), validated against the policy's `decision` schema, which every mutation's description and MCP output schema carry. `callByName` on the worker and `call` on a node service run an operation by its dotted name through the same policy.
- e9a25ec: Readiness is read at `slotform build`, which `slotform deploy` runs first, instead of as a deploy check: the build stops with `WORKER_NOT_READY` naming each missing delivery callback. Node provides `api.slots.builtWorkerReadiness` too: it bundles the worker with the server bundle's settings and runs it in a child process, so a Node app is refused at build, not only at start.
- 26ca865: One app can speak to several installations of its server at once. `createApi` and `createWsClient` take `installation`, a name for the one they reach: it is part of every query's key, so two installations never share an answer, and each keeps its own caller, write queue and reach. A write refreshes only what was read from the installation it was made on, a session that ends clears only that one's answers, and a lost connection holds only its writes. `callerLost` and `authorityMoved` take the name, and `onCallerChange` passes it.
  
  `invalidateForWrites(client, change)` takes the change as one object, `{ writes, records, scope, installation }`. A read or a change whose scope id is not known meets every id of that scope. `scoped(api, ids)` lets a mutation whose scope is not among the ids pass, as it did a query. A `SubmissionStatus` is given where the submission was sent. `fetchNext` (`@slotform/query/read`) loads a pages read's next page outside its hook.
- 0932f4b: `createWsClient` takes `open`, the function that opens its socket in place of `new WebSocket(url)`, for a page that reaches its server through another process. `ClientSocket` is what that function returns.

### Patch Changes

- 0959b91: A Worker whose only work is `src/worker/queue.ts` or `scheduled.ts` builds without a route; `policy.ts` and `provided.ts` still need operations. On Node, a client with no worker or service is served as a static host.
- e17d58c: A built server loads the app's worker and services after it has checked its port and environment, as the source form does, so a bad `PORT` leaves the app's code unread. The generated entry passes `modules` as loaders.
- d26a279: A deploy to a wrangler environment that binds fewer stores than the top level is refused, naming them. A Worker whose database binding is not a D1 database says so as it starts. A Node build with nothing to run fails instead of writing nothing.
- f6c1ad0: Node dev watches `src` and the generated server modules only, so an install that touches `node_modules` no longer restarts the server. Cloudflare mirrors `.dev.vars` into `.slotform/dev.vars` and hands it to `wrangler dev` with `--env-file`: the generated `wrangler.toml` run by hand reads no dev value.
- 14b1e70: `slotform dev` generates again when an operation, a service, a web route or a phone route is added or removed, and applies a saved schema to the local database: no watcher on a folder had attached. A `WatcherSpec` is a `name`, a `path` from the app's root, which may not exist yet, and an optional `onEdit`; `paths`, `ignore`, `debounce` and `handler` are gone. A web route file added while the dev server runs is served without a restart.
- 0fce386: `add` splices a configured plugin's new options into the source of its options object, so Biome leaves no blank line between a multi-line property and the next. db's D1 question joins `cloudflare`, so adding Cloudflare to a SQLite app asks for the D1 id. Vite writes `.slotform/vite-env.d.ts` (Vite's client types), which the web app project includes, so an app with `vite` alone type-checks. Node dev also restarts on edits to the workspace packages the app depends on, outside their `node_modules`.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- c427935: Stopping a server during startup waits for acquired resources to be released in reverse order. Stop and failed startup share a single shutdown, even if closing HTTP fails.
- b478245: Two services of one name stop a Node server's start, and two `[[queues.consumers]]` entries for one queue stop generation.
- 8dcab5d: `slotform screens test` runs in an app without the api plugin: the module every screen loads no longer imports `@slotform/api`.
- 17a6f46: `slotform screens serve --watch` serves the web client from Vite's dev server and runs the server under `node --watch`, for working on the app against the seeded server. A served entry reads its public address from `SLOTFORM_SERVE_URL`. A server that stops ends the run with the last lines of its log, and a signal during startup stops the server being started.
- c427935: Connection status and live channel answers now stay separate when several installations use the same WebSocket URL.
- c427935: Multiple local subscribers to a channel share one join and leave only when the last subscriber leaves. Duplicate join frames no longer run channel hooks again.
- fab0bfe: The server bundle is built into a staging directory and replaces the previous one only once it built, so a failed build leaves the last good bundle in place.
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
- Updated dependencies [eb72214]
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
- Updated dependencies [83b79a9]
- Updated dependencies [c200cff]
- Updated dependencies [938d9ec]
- Updated dependencies [6b06a7b]
- Updated dependencies [e035abf]
- Updated dependencies [0fce386]
- Updated dependencies [b478245]
- Updated dependencies [8377231]
- Updated dependencies [c267d39]
- Updated dependencies [3c2df99]
- Updated dependencies [ffd8de0]
- Updated dependencies [926b09d]
- Updated dependencies [74a89cd]
- Updated dependencies [b059958]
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
- Updated dependencies [edbfe5a]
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
- Updated dependencies [e9a25ec]
- Updated dependencies [b2f1618]
- Updated dependencies [d0a2ccb]
- Updated dependencies [bca8995]
- Updated dependencies [74f63dc]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [57266ce]
- Updated dependencies [3fe974a]
- Updated dependencies [08e7243]
- Updated dependencies [2cdeada]
- Updated dependencies [0de9273]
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
- Updated dependencies [5c3f641]
- Updated dependencies [ecacf97]
- Updated dependencies [47a1fa6]
- Updated dependencies [65defb7]
- Updated dependencies [17a6f46]
- Updated dependencies [c427935]
- Updated dependencies [26ca865]
- Updated dependencies [214fe47]
- Updated dependencies [cfa0527]
- Updated dependencies [4f7845c]
- Updated dependencies [2eb22d8]
- Updated dependencies [927ab9b]
- Updated dependencies [0ab5fba]
- Updated dependencies [d24b21a]
- Updated dependencies [ba3e422]
- Updated dependencies [7c21ea8]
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
  - @slotform/screens@0.4.0
  - @slotform/vite@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/ui-core@0.3.0
  - @slotform/query@0.3.0
  - @slotform/screens@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Minor Changes

- e0e62c3: The source entry (`node .slotform/server.ts`) runs the same boot tasks as the bundle before services start, outside dev, so a source-run server applies its committed migrations at start. The slot `node.slots.bundleEntries` is `node.slots.bootEntries` (type `BootEntry`); a boot task names a file it reads by its copy's `to` through `copied(to)`.

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [bfef2b8]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
- Updated dependencies [c8e624f]
- Updated dependencies [cedbe2b]
  - @slotform/api@0.2.0
  - @slotform/vite@0.2.0
  - @slotform/screens@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/query@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/api@0.1.1
  - @slotform/query@0.1.1
  - @slotform/screens@0.1.1
  - @slotform/vite@0.1.1
