# @slotform/expo

## 0.5.0

### Patch Changes

- Updated dependencies [c24520b]
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
  - @slotform/api@0.5.0
  - @slotform/cli@0.5.0
  - @slotform/ui-core@0.5.0

## 0.4.0

### Minor Changes

- 6bdf021: `slotform add` and `slotform remove` write `slotform.config.ts` formatted, imports sorted into one block. A scaffold may `amend` the app's existing copy: adding auth to an app with a schema adds `export * from "@slotform/auth/schema"` to `src/schema/index.ts`. A change creates every scaffold the added plugins newly contribute, integration scaffolds included. A prompt's `confirm` takes a default. `slotform add auth` in an app with `expo()` asks whether the phone signs in (yes without a terminal). Expo's `nativeModules` slot installs the modules a plugin needs at the installed SDK's versions and lists their config plugins; auth with `expo: true` names the ones `@better-auth/expo` imports. `slotform unlink` leaves no empty `.slotform/`.
- be0da0b: Breaking: The app's client is `api`, from `createApi<AppRouter>(config)`: `api.x.y.query(input)` is a `Query` paged by the operation's declaration, `api.x.y.mutation()` a `Mutation`, `useQuery(query)` the state `{ data, status, error, refreshing }`, `useMutation(mutation)` the send, `useRefresh()` an explicit refresh. `Read`, `useRead`, `createApiQueryUtils`, `ProcedureCall` and the re-exported TanStack hooks are gone. The generated schema carries each operation's `reads`, `writes` and new query `lifetime` (`"observed"` answers are never preloaded, kept after their last observer or drawn stale); the `x-slotform-reads`/`x-slotform-writes` headers and `skipAutoInvalidation` are removed. Every send carries a submission id of its own. A mutation that may have applied refreshes what its writes meet within its scope id.
- 2cdeada: Breaking: a declined command fails. Answering no to `slotform deploy`, `add`, `remove`, `db push`, `db generate`, `db reset`, `db seed` or an Expo command prints "Declined: nothing was done." and exits 1, where some exited 0. For plugin authors, `approvePlan` returns nothing and ends the command itself on a no: drop the check of its result.
- edbfe5a: Breaking: A destination's `key` names its whole origin, scheme and port included, so no two servers share a secure-store entry, and a production build refuses a server that is not `https`. `DestinationContext` tells `QueryProvider` which server the app talks to, and another server is another caller.
- 6b06a7b: Breaking: EAS builds and updates read their profiles from `eas.json`, `extends` included, every time they run, and always name the one they act on: `slotform expo build --profile <name>` and `slotform expo update --profile <name>` (the update goes to that profile's `channel` and `environment`). `expo({ easProfiles, updateChannel })` are removed, and the scaffolded profiles declare their channel and environment.
  
  `slotform expo update` and `slotform expo prebuild --clean` (when a native directory exists) print their plan and run once it is approved: in a terminal by answering, without one with `--approve <digest>` of that exact plan. The update's plan names the project, profile, channel, environment, platform, runtime version and message from `eas.json` and `expo config`.
  
  `@slotform/cli` exports `approvePlan` and `APPROVE_FLAG`, the reviewed-plan approval `@slotform/db`'s destructive commands use; their refusals' codes are now `PLAN_CHANGED` and `PLAN_UNATTENDED`.
- a09ad99: Breaking: The phone talks to a destination, one server and everything kept for it. `@slotform/expo/client` exports `createDestinations(origin)`: each destination has its `fetch` (stamps the build headers, refuses to send once the app has left the server, and rejects an answer that lands after a switch with `DestinationLeft`), a storage-safe `key`, `updateRequired` set by the server's `426` and kept per server, and a `signal`. The generated entry mounts `DestinationRoot` outermost, so a switch remounts providers, caches and screens. `createVersionGatedFetch` and `onUpdateRequired` are gone.
  
  `.slotform/native.ts` is generated from the configured RPC prefix and the target's dev origin: `destinations`, `rpcUrl(destination)`, `scheme` and `authStoragePrefix(destination)`; the `src/lib/api.ts` starter exports `apiFor(destination)`.
  
  The version floor is the serving API's: `api({ minNativeBuild })` walls the RPC endpoint on Node and Workers alike, from `@slotform/api/version-gate`. `expo({ minNativeBuild })`, `@slotform/expo/version-gate` and the `VERSION_GATE_METRICS` Analytics Engine binding are removed, and `@slotform/expo` no longer depends on `@slotform/cloudflare`.
  
  The app's identity is `app.json`, written once at init: name, slug, scheme, bundle identifier and package no longer follow `app.name` or `app.domain` after that. `expo({ scheme })` and `expo({ appStoreId })` are removed: set `expo.scheme` and `ios.appStoreUrl` in `app.json`.
  
  `@slotform/auth/expo`'s `createAuthClient` takes a fixed `baseURL` and an optional `fetch`; build one per destination with its own `storagePrefix`, so one server's session is never sent to another.
  
  The most recently created API client is the registered one, so `useAbility` follows a switch.
- 38fa36a: The phone's API client sends its session: the `src/lib/api.ts` starter's `apiFor(destination, session)` takes the destination's auth client and sends `getCookie()` as the `Cookie` header with `credentials: "omit"`, as Better Auth's Expo client requires. `.slotform/native.ts` re-exports `AppRouter` from the server the app is typed by (`.slotform/worker`, or `.slotform/server` under `api({ server })`, named by the new `api.slots.routerTypes`), and the starter imports it from there.
- 7079a70: Breaking: An operation is defined once with `query(config)` or `mutation(config)` from `virtual:slotform-operations` (was `procedure(config)` from `virtual:slotform-procedure`), then `.input()`, `.output()`, a mutation's `.decision()` and `.run(handler)` (was `.query(handler)` or `.mutation(handler)`). One executor runs it on the client, MCP, the CLI and direct calls, answering a typed outcome. An exposed query declares its output; a mutation without one answers `null` everywhere. A plugin's `routes(operations)` receives `{ query, mutation }`. Auth declares the output of every query and of the mutations a caller reads: the session answers without its token, beside any field a custom session adds.
- 6bdf021: `@slotform/api` is an optional peer of expo and cloudflare. An Expo app without `api()` installs no server packages, generates no `.slotform/native.ts` and no `DestinationRoot`, and gets `src/lib/api.ts` only with `query()`. Cloudflare reads the API through one private `served` slot that is empty without `api()`.

### Patch Changes

- de1ec28: The Vite and Expo dev servers' origins stay trusted in dev when `app.origins` is set, so the configured port and the trusted origin always agree; `slotform dev` refuses before starting anything when two dev processes claim one port.
- 5710a2e: `slotform dev` starts in an app with both `api()` and `expo()`: the API's route watcher and the phone's route watcher no longer share the name `routes`, which stopped every such dev session at once.
- 14b1e70: `slotform dev` generates again when an operation, a service, a web route or a phone route is added or removed, and applies a saved schema to the local database: no watcher on a folder had attached. A `WatcherSpec` is a `name`, a `path` from the app's root, which may not exist yet, and an optional `onEdit`; `paths`, `ignore`, `debounce` and `handler` are gone. A web route file added while the dev server runs is served without a restart.
- 46b4423: The phone capture guide draws an empty state by setting the local state aside instead of deleting it, and shutting down removes only the port mapping the session made.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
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
- Updated dependencies [0e05371]
- Updated dependencies [e9a25ec]
- Updated dependencies [b2f1618]
- Updated dependencies [d0a2ccb]
- Updated dependencies [bca8995]
- Updated dependencies [74f63dc]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [08e7243]
- Updated dependencies [0de9273]
- Updated dependencies [5c3f641]
- Updated dependencies [ecacf97]
- Updated dependencies [47a1fa6]
- Updated dependencies [26ca865]
- Updated dependencies [214fe47]
- Updated dependencies [cfa0527]
- Updated dependencies [927ab9b]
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

## 0.3.0

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/ui-core@0.3.0
  - @slotform/cloudflare@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
  - @slotform/api@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/cloudflare@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/api@0.1.1
  - @slotform/cloudflare@0.1.1
