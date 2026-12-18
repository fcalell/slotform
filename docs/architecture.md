# Slotform architecture

The CLI owns the lifecycle and resolves one project for each command (`lib/project.ts`): the config entry carries its plugin's definition, so a plugin comes from the package the app imported, in a canonical order derived from requirements, with missing, ambiguous and version-mismatched plugins reported before anything is written. A contribution to a plugin that is not configured is inert; reading such a plugin's derived or unseeded slot fails with the read chain, and `ctx.has(name)` guards an optional integration. A plugin owns its contributions and the generated files recorded in `.slotform/outputs.json`; a scaffold belongs to the app from creation. `add`, `remove` and `init` journal their edits in `.slotform/change/`, roll back on failure or cancellation, and leave a record `slotform recover` restores after an interruption. The same mechanism supports built-in and external plugins. Coordination through incidental mutable state is invisible to the graph.

## Generation and target lifetimes

Server and client code share generated facts, including each exposed operation's descriptor (input, result, scope key, revision) and scope keys. Stale generation can look like missing scope or a form that no longer matches the server. Linked packages also need a coherent dependency graph: duplicate plugin instances can separate a contribution from its reader. A linked checkout and a packaged consumer exercise different failure modes.

Workers and long-running Node services share contracts, not process lifetimes. Node records the cleanup returned by successful service starts. It cannot infer cleanup for resources allocated before a service fails to return. A listening server does not prove a development database was initialized before the first service write. See [integration findings](discovery/redesign/integration.md).

Expo generates app configuration, route types and an entry when routing is enabled. Its API template is a starting point owned by the app. The web provider contribution does not mount providers on the phone. The native app owns its components, provider setup and response to an outdated build. See [phone setup](../plugins/expo/guide/add-a-phone-screen.md).

## Operations

An app defines an operation once, with `query(config)` or `mutation(config)` from the generated `virtual:slotform-operations` (`.slotform/operations.ts`, `createOperations` bound to the app's context, entities and role statements), then `.input()`, `.output()`, a mutation's `.decision()` and `.run(handler)`. A plugin's `routes(operations)` receives the same `{ query, mutation }`; auth's are `AuthOperations`. The kind is part of the definition: a query that declares `writes` or `repeatable`, a mutation that pages or declares `reads`, and `.decision()` on a query are type errors and generation diagnostics.

One executor (`plugins/api/src/execute.ts`) runs every call, whether it arrives by the generated client, MCP, the CLI or a direct `worker.call`. It checks exposure, identity, the application's policy (`src/worker/policy.ts`: `discover`, `authorize`, `project`), the submission's revision, input, scope and role, runs the handler and validates the projected result. It answers one typed outcome: done, decision, refused with a reason, failed, applied (committed, result withheld) or unknown. The client throws everything but done as an `OutcomeError`. A mutation without `.output()` answers `null` everywhere. An operation reaches an adapter only when it declares `expose`; `.slotform/schema.ts` holds the descriptors of the client-exposed ones, never a handler or credential. The cost is that every adapter shares the executor's outcome vocabulary, so a transport-specific error code is not part of the contract. The contract types are `@slotform/api/operation`.

**Not yet shipped.** The Stead consumer (J2) has not moved to this surface, no app with auth generates end to end, and the real organization proof and MCP exercise wait on it. See the [integration findings](discovery/redesign/integration.md#slotform-and-stead-integration-review).

## Identity and access

The worker establishes the caller once per listener and request (`plugins/api/src/credential.ts`): `context.credential` is browser (a session cookie), device (an `stk_` bearer key), delegated (an MCP token, carrying its identity), public, or development (nothing presented while `SLOTFORM_DEV=1`). Identity is read only from the presented credential, past Better Auth's cookie cache; public, development and a call without a credential (a job, a direct call) are refused where `auth: true`. Managing devices and connected apps needs a browser credential.

Sign-up is `open` or `closed`; closed admits only the owner address and pending invitations, decided on each store when the account would be created, never from an empty table. An MCP grant is bound to one consent revision: a token carries the scopes it was issued with, intersected with the current consent, and a new consent replaces the revision and the client's tokens. The sole owner of an organization cannot delete their account.

Authority loss is one event, `AuthorityLoss` on `AUTHORITY_LOST_CHANNEL` (`node:diagnostics_channel`, server process): a session ends, a grant revision goes, a membership goes, or an account goes. The Node hub retires every matching socket (drops it from its channels and its queued frames, then closes it) and re-reads authority from `/api/auth/still-authorized` at upgrade and before each join. The trade-off is that Workers have no hub, and a Worker request reads authority anew each time.

Each enabled sign-in method requires its delivery callback (`plugins/auth/src/worker/deliveries.ts`): `emailOtp` needs `sendOTP`, `magicLink` `sendMagicLink`, `organization` `sendInvitation`. A runtime plugin reports what it lacks through `readiness()`, and the worker aggregates it. Under `SLOTFORM_DEV=1` a missing delivery writes to the console; elsewhere the Node server refuses to start and a Worker refuses every request, naming each callback and its method. `slotform deploy` reads the same readiness from the built worker through `api.slots.builtWorkerReadiness`: Cloudflare builds the bundle with `wrangler deploy --dry-run` and runs it locally, which costs seconds per deploy. Nothing scaffolds a callbacks file.

## Scope and reads

The route resolves scope identifiers. Generated operation metadata tells the binding which identity to add to a call. Keeping that identity in the input also keeps it in the cache key. Calls outside the boundary need explicit scope. A visible route or a cache hit is not a server authorization check.

UI core knows no query library. Its React hooks observe reads through the port the query provider supplies: plain runtime functions and four hooks (`useReads`, `useWindowState`, `useNextPage`, `useSend`) that the binding implements over TanStack Query. A read's options are opaque to UI core beyond their key, so replacing the observer touches the binding alone; the cost is that the port is the one observer contract both sides keep. Dependency metadata drives refresh. A derived selection is a projection, not a separate source of truth. The [operation design](design/operations.md) describes the target consumer boundary, not the current export surface.

## UI ownership

A consumer places a collection or form. Its rows and fields are descriptors. Hosts can window, align and render loading states without creating a second public component for every internal part. The trade-off is that an internal part is exercised through its host, and a loading placeholder cannot know every detail of future data.

A form derives controls, optionality and enum values from the generated operation schema. The application supplies missing semantics and choices that depend on the draft. A hidden identifier and an editable field are different sources for the same submitted object. The server still validates it.

Current acts carry confirmation and completion behavior. A sheet mounted in the root outlet owns live state and reads. Passing a frozen set of props captured at activation would lose subsequent selections and updates. Hosts still differ in how they interpret actions. See the [component evidence](discovery/redesign/components.md#engineering-findings).

Drag state outlives a virtualized row. The selection can represent a query, not only visible identifiers. A named drop target gives keyboard users an alternative. Movement can be shown immediately and reconciled with the next read. Navigation and list changes avoid whole-view transitions that block input while a snapshot animates.

The shell's persistent region is independent of audio. The application connects an output and mounts the player controls. This keeps listeners and platform audio dependencies out of apps that do not play media. The shared player supports one output per page. Route-local controls do not have the same lifetime as the shell.
