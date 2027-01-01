# @slotform/auth

## 0.5.0

### Minor Changes

- c24520b: Breaking: configure sign-in methods once in `auth()`. React apps import `createAuthClient` and `AuthClient` from the generated `.slotform/auth.ts` instead of `@slotform/auth/client`. Call `createAuthClient()` or pass only `{ baseURL }`. Import `hashDeviceKey` from `@slotform/auth/runtime/devices`.
  
  Setup installs the Better Auth peers selected by passkeys, device keys, Expo and MCP authorization. When upgrading or editing methods by hand, install the missing dependencies listed by `slotform inspect` at the versions shown and run `slotform generate`. The MCP server itself needs `mcp()` and `src/worker/mcp.ts`.

### Patch Changes

- Updated dependencies [c24520b]
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [e60124c]
- Updated dependencies [c24520b]
  - @slotform/api@0.5.0
  - @slotform/db@0.5.0
  - @slotform/cli@0.5.0
  - @slotform/screens@0.5.0
  - @slotform/cloudflare@0.5.0
  - @slotform/expo@0.5.0
  - @slotform/react@0.5.0

## 0.4.0

### Minor Changes

- b2f1618: An ability keeps its type from server to client: `packAbility` returns `PackedRuleSet<Tuple>` and `useAbility`/`ability` given those rules return an ability typed by the server's `defineAbility`, so a misspelt action or subject is a type error. `PackedRules` is renamed `PackedRuleSet`.
- 2cdeada: Breaking: deleting an account happens whole or not at all. The user row is deleted in one statement that also refuses an organization's last owner, and the database takes the memberships, invitations sent, connected-app grants and consents with it; an OAuth client the user registered stays, without an owner. The foreign keys changed: run `slotform db generate` and apply the migration.
- 6bdf021: `slotform add` and `slotform remove` write `slotform.config.ts` formatted, imports sorted into one block. A scaffold may `amend` the app's existing copy: adding auth to an app with a schema adds `export * from "@slotform/auth/schema"` to `src/schema/index.ts`. A change creates every scaffold the added plugins newly contribute, integration scaffolds included. A prompt's `confirm` takes a default. `slotform add auth` in an app with `expo()` asks whether the phone signs in (yes without a terminal). Expo's `nativeModules` slot installs the modules a plugin needs at the installed SDK's versions and lists their config plugins; auth with `expo: true` names the ones `@better-auth/expo` imports. `slotform unlink` leaves no empty `.slotform/`.
- 39fdd72: Breaking: The caller's credential kind (`browser`, `device`, `delegated`, `public`, `development`) is `context.credential`, established once per listener and request; `auth: true` reads identity from it alone and `_caller` is gone. Lost authority is one `AuthorityLoss` event on `AUTHORITY_LOST_CHANNEL` (replacing `session-ended`), and the Node hub's `ws.retire(loss)` replaces `ws.closeSession(id)`; the hub re-reads authority before each join and sends nothing past expiry. Device and connected-app management needs a browser credential. An auth refusal carries its field errors as issues.
- ee8a297: Breaking: Auth's delivery callbacks are required by the methods that use them (`sendOTP` by `emailOtp`, `sendMagicLink` by `magicLink`, `sendInvitation` by `organization`) and no longer scaffolded: the throwing `src/worker/plugins/auth.ts` template and its marker scan are gone, and a plugin's callbacks file is never generated. A missing delivery writes to the console under `SLOTFORM_DEV=1`; anywhere else the server refuses to start, naming each callback and its method. A runtime plugin reports what it lacks through `readiness()`, and the worker export carries the aggregate as `readiness()`; the start refusal reads "the server is not ready". `slotform deploy` reads that readiness from the built worker (`api.slots.builtWorkerReadiness`, which Cloudflare provides by building with `wrangler deploy --dry-run` and running the bundle locally) and refuses before deploying.
- 5ca4bf0: Init and add resolve required peers before loading plugins. Apps no longer need to install Better Auth, CASL, oRPC or entities for Slotform. Use `hashDeviceKey` from `@slotform/auth/runtime` for device key lookups. Screens uses the API plugin's transport when previewing operations.
- 3b72828: With `devices: true`, the auth instance's `api.createApiKey({ body: { name, userId } })` is typed, so a server's own bootstrap (a host's local command line, say) issues a member a device key without a browser. Revoking it through `auth.devices.revoke`, or deleting its row, ends it.
- c46c352: Auth reaches Cloudflare, React and Screens, Cloudflare reaches Vite and Screens, and Node reaches Vite and Screens through `slotsOf` references, and those packages (with Node's Query, which only `@slotform/node/client` and `/live` use) are optional peers: an app installs them only when it configures them. Screens keeps Query: its settle check reads Query's stream marker.
- b2f1618: `inviteMember(context, body, write)` from `@slotform/auth/runtime` lets your own procedure invite a member as its caller (a session or an MCP agent's grant) and write its own rows; when `write` throws, the invitation is cancelled.
- 82eb91d: `POST /mcp` takes a device key: with `devices: true` and `src/worker/mcp.ts`, an MCP client sends `Authorization: Bearer <key>` and its calls run as that device. `mcp: true` is needed only for clients that sign in through the browser.
- d1aaa38: `auth({ mcp: true })` works without `organization`: a grant then acts for the person who gave it, and its `organizationId` is null. An ended grant is published without an organization.
- a09ad99: Breaking: The phone talks to a destination, one server and everything kept for it. `@slotform/expo/client` exports `createDestinations(origin)`: each destination has its `fetch` (stamps the build headers, refuses to send once the app has left the server, and rejects an answer that lands after a switch with `DestinationLeft`), a storage-safe `key`, `updateRequired` set by the server's `426` and kept per server, and a `signal`. The generated entry mounts `DestinationRoot` outermost, so a switch remounts providers, caches and screens. `createVersionGatedFetch` and `onUpdateRequired` are gone.
  
  `.slotform/native.ts` is generated from the configured RPC prefix and the target's dev origin: `destinations`, `rpcUrl(destination)`, `scheme` and `authStoragePrefix(destination)`; the `src/lib/api.ts` starter exports `apiFor(destination)`.
  
  The version floor is the serving API's: `api({ minNativeBuild })` walls the RPC endpoint on Node and Workers alike, from `@slotform/api/version-gate`. `expo({ minNativeBuild })`, `@slotform/expo/version-gate` and the `VERSION_GATE_METRICS` Analytics Engine binding are removed, and `@slotform/expo` no longer depends on `@slotform/cloudflare`.
  
  The app's identity is `app.json`, written once at init: name, slug, scheme, bundle identifier and package no longer follow `app.name` or `app.domain` after that. `expo({ scheme })` and `expo({ appStoreId })` are removed: set `expo.scheme` and `ios.appStoreUrl` in `app.json`.
  
  `@slotform/auth/expo`'s `createAuthClient` takes a fixed `baseURL` and an optional `fetch`; build one per destination with its own `storagePrefix`, so one server's session is never sent to another.
  
  The most recently created API client is the registered one, so `useAbility` follows a switch.
- edbfe5a: A Node app runs on PostgreSQL 16 or later: `db({ dialect: "postgres", urlVar: "DATABASE_URL" })`, with its own types from `@slotform/db/orm/postgres`, the auth tables from `@slotform/auth/schema/postgres`, one bounded pool per process, read-only transactions behind a query's `context.db`, every `slotform db` command, and the seeded server on a scratch database. The server checks the applied migrations at boot and never applies them: `slotform db apply` or `applyPostgresMigrations` does, as the role that owns the schema.
  
  Breaking: under `node()`, `db()` names its `dialect` (`db({ dialect: "sqlite", path })`), and `pg` is the app's own dependency. `scopesOf` is no longer exported from `@slotform/auth/schema/oauth`. A scope's `table` is `null` for the organization.
  
  The device limit and an organization's last owner are decided inside the write, on every database, so calls at once on several servers admit one. A held WebSocket reads its credentials again every 30 seconds and closes when access ended on another server. On Workers, a client that leaves a stream aborts the handler's `signal`.
- 7079a70: Breaking: An operation is defined once with `query(config)` or `mutation(config)` from `virtual:slotform-operations` (was `procedure(config)` from `virtual:slotform-procedure`), then `.input()`, `.output()`, a mutation's `.decision()` and `.run(handler)` (was `.query(handler)` or `.mutation(handler)`). One executor runs it on the client, MCP, the CLI and direct calls, answering a typed outcome. An exposed query declares its output; a mutation without one answers `null` everywhere. A plugin's `routes(operations)` receives `{ query, mutation }`. Auth declares the output of every query and of the mutations a caller reads: the session answers without its token, beside any field a custom session adds.
- 0e05371: A runtime plugin answers requests through `serve: { paths, fetch }` in place of `fetch`: its paths are declared, an overlap with another plugin or the app's operations stops the start, and the app's `useAfterContext` middleware runs before it. The plugin contributes each path to `api.slots.routePrefixes`, which sends it to the worker.
- bca8995: `refusal` reads the message of every 4xx the server wrote, 401, 403, 404 and 429 included, so a member sees why an act was refused. Slotform's own refusals read "Your role cannot do this" and "Sign in again to go on".

### Patch Changes

- 128e446: `init` offers the app name as a slug for the cookie prefix (`my-app`, not `My App`), and `auth({ cookies: { prefix } })` refuses a prefix that is no cookie-name token. A prefix with a space named the session cookie `My App.session_token`, which RFC 6265 does not allow.
- a5e7bca: An MCP client known by its metadata document connects on Cloudflare Workers: the metadata transport no longer builds a `Request` from the CIMD plugin's `redirect: "error"` init, which workerd refuses, so the document was never fetched there. It fetches with `redirect: "manual"`, and a redirect answers as a non-200 the plugin refuses.
- 17ee19f: A device key's 600 lookups a minute are counted by the minute. They were counted until the key had rested for a whole minute, so a key that kept a live connection open was refused after 600 lookups in all, however slow.
- 4273572: Two devices added at once by one user on one server can no longer pass the device limit together.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- f03ddf6: Closed sign-up checks eligibility again once the account row exists: an account whose invitation lapsed or was cancelled between the check and the insert is removed and refused, on SQLite and D1 alike. `inviteMember` holds the invitation mail until its `write` succeeded, so a failed write sends nothing.
- ea8a0b1: Provider-owned organization calls (update, delete, set active, active member, member role and removal, invitation creation) refuse as missing unless the caller holds the organization under the app's membership condition, as the tenancy resolver does.
- e08f672: A plugin's question can name the plugins whose later arrival asks it again (`PromptSpec.joins`); its answer merges into the configured plugin's call. `slotform add expo` in an app with `auth()` asks whether the phone signs in and, by default, writes `expo: true`, installs the phone's sign-in modules and lists their config plugins; the plan shows the change.
- b478245: A scope whose row moved to another parent while its access was read resolves to nothing.
- c427935: An authority recheck cancels any older session fetch first. The session operation checks the session store even when the client asks to use the cookie cache.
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
- Updated dependencies [b7a0e56]
- Updated dependencies [729f040]
- Updated dependencies [edbfe5a]
- Updated dependencies [183e9d8]
- Updated dependencies [b452fb2]
- Updated dependencies [bc29a6e]
- Updated dependencies [b5ca1c8]
- Updated dependencies [8e696c9]
- Updated dependencies [970a0c9]
- Updated dependencies [c427935]
- Updated dependencies [48a0677]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [d26a279]
- Updated dependencies [e8dbdf6]
- Updated dependencies [edbfe5a]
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
- Updated dependencies [46b4423]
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
- Updated dependencies [b5ff39d]
- Updated dependencies [edbfe5a]
- Updated dependencies [b417231]
- Updated dependencies [b478245]
- Updated dependencies [edbfe5a]
- Updated dependencies [7079a70]
- Updated dependencies [6bdf021]
- Updated dependencies [b3f33e8]
- Updated dependencies [0e05371]
- Updated dependencies [39728f2]
- Updated dependencies [c427935]
- Updated dependencies [e08f672]
- Updated dependencies [5040bdf]
- Updated dependencies [0e05371]
- Updated dependencies [42adbda]
- Updated dependencies [e9a25ec]
- Updated dependencies [d0a2ccb]
- Updated dependencies [bca8995]
- Updated dependencies [74f63dc]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [57266ce]
- Updated dependencies [3fe974a]
- Updated dependencies [be2247b]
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
- Updated dependencies [f5f31d6]
- Updated dependencies [927ab9b]
- Updated dependencies [0ab5fba]
- Updated dependencies [d24b21a]
- Updated dependencies [ba3e422]
- Updated dependencies [7c21ea8]
- Updated dependencies [c427935]
- Updated dependencies [edbfe5a]
- Updated dependencies [b478245]
- Updated dependencies [e2eb56f]
- Updated dependencies [2ee3c47]
- Updated dependencies [cf7975e]
- Updated dependencies [c6f37fd]
- Updated dependencies [9ba40f6]
- Updated dependencies [e539d35]
  - @slotform/api@0.4.0
  - @slotform/cli@0.4.0
  - @slotform/db@0.4.0
  - @slotform/expo@0.4.0
  - @slotform/screens@0.4.0
  - @slotform/cloudflare@0.4.0
  - @slotform/react@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/screens@0.3.0
  - @slotform/cloudflare@0.3.0
  - @slotform/db@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0

## 0.2.0

### Minor Changes

- e0e62c3: `signInWithGoogleNative` and `signInWithAppleNative` move from `@slotform/auth/expo` to `@slotform/auth/expo/google` and `@slotform/auth/expo/apple`, each importing its SDK statically, so a phone app on the browser flow bundles without either optional peer. `NativeAppleSignInOptions.requestedScopes` is `AppleAuthenticationScope[]`.

### Patch Changes

- bfef2b8: An app's own Better Auth plugin endpoints have screens fixtures: `defineFixtures<AppRouter & AuthEndpoints<typeof callbacks>>` (`AuthEndpoints` from `@slotform/auth/screens-fixtures`) types them at their path under `/api/auth`, and the workbench answers every prefix but the oRPC endpoint's in plain JSON, the wire Better Auth's client reads.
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
  - @slotform/db@0.2.0
  - @slotform/cloudflare@0.2.0

## 0.1.1

### Patch Changes

- 99c0d19: `@slotform/auth/runtime` exports `ScopeLookup`, so an app using auth scopes emits the declarations of its generated `.slotform/worker.ts` and `.slotform/procedure.ts`. `@slotform/biome-config` names Biome `^2.6.8` as an optional peer, the release its `markdown` and `yaml` keys need.
- @slotform/cli@0.1.1
  - @slotform/api@0.1.1
  - @slotform/cloudflare@0.1.1
  - @slotform/db@0.1.1
  - @slotform/screens@0.1.1
