# Slotform architecture

An application owns its business rules. Plugins own integrations. The CLI connects them without knowing what a database, router or sign-in method does. A new option belongs in the application only when it expresses a choice the framework cannot infer.

## Plugin boundaries

A plugin publishes typed slots. Other plugins contribute values or derive new ones from them. The graph orders those dependencies, irrespective of configuration order. Passing a value through shared state would hide the dependency from that graph. Bundled and external plugins use the same contract.

A plugin owns its implementation libraries. Peers are runtimes or contracts shared with the app. Setup reads manifests before importing plugins and resolves missing required peers in a temporary project. Optional integrations use type-only imports and contribute nothing if the receiving plugin is absent.

The configured plugin graph selects the dependencies an integration needs. Removing a feature does not remove a library the application imports itself. Auth has one configuration: generation imports only the selected sign-in and account features.

A duplicate plugin installation can split a slot from its contributors. A linked checkout can also hide files missing from a tarball. The [optional integration checks](../.changeset/README.md#optional-integration-checks) compare linked and packaged installs to catch both failures.

## Generated and owned files

Slotform stages generated files as a set and refuses to use an interrupted generation. A partial set can otherwise look like an application bug. The guide index resolves pages from installed packages so that people and coding agents see advice for the versions actually in use.

A scaffold belongs to the app from creation. Later additions change it only through the scaffold's own amendment. This distinction lets developers edit a route without protecting their work from each regeneration.

Documentation indexing runs in a worker because loading MDX through Vite can change the process environment for the subsequent production build. The generated catalog lists every article independently of the navigation tree. Omitting a link is not a way to withhold a page from publication.

## Targets

Generation selects the runtime and database driver. Sharing a server contract doesn't imply sharing its lifetime. A Worker checks access on each request. Node checks origins and credentials at the listener, before passing an upgrade to the WebSocket plugin. The plugin owns the channels and closes connections when access expires. Revocation is local to the process that observed it, so other processes periodically recheck their sockets. Only the live client integrates with Query. Plain subscriptions need no cache or Query provider.

Listening is optional on Node. A process using standard input still gets service startup and orderly shutdown. Features that require a port reject that configuration rather than silently starting a listener.

One database configuration selects a driver. The database plugin owns schema discovery, migration checks and seed policy. A SQLite file and D1 share a SQL dialect, not a transaction model. Each driver owns its connections, read restrictions and how it applies a change.

SQLite has a single file owner and migrates at startup. Slotform connects Drizzle to Node's built-in SQLite to avoid shipping native binaries. A PostgreSQL application role need not alter tables: the server checks migrations at startup but never applies them.

Expo and web clients can use the same API. The native app owns its components and how it responds to an outdated build. A client-reported build number is not evidence of authority.

## Operations

An operation defines one result. Each adapter sees only its own exposure settings. MCP is an optional plugin. Its tools use the same executor as the typed client, command line and direct server calls for validation, policy and outcomes. Transport failures don't get their own business semantics.

Three checks answer different questions:

- **Contract:** does the caller still mean the same operation? A stale contract is refused.
- **Record:** is this still the version the caller edited? Check ownership and revision in the write itself. Return the revision that statement produced, since a later read could see another writer.
- **Selection:** are these still the rows the person reviewed? The server evaluates the filter, including rows outside the visible page. Review is never authorization.

A query's database handle rejects writes. Other handles are the application's responsibility. Identity comes from checking the credential, not a cached session cookie. Limits such as the last owner of an organization must hold inside the write across processes. A build checks message delivery configuration against the built worker, before a broken sign-in path reaches users.

## Reads and writes

The API defines cursor and window results, selection review and revision checks without requiring a database. The database plugin implements SQL ordering, pagination and selection against the caller's supplied handle so a scoped transaction keeps its permissions and locks.

Scope travels in the operation input and therefore in the cache key. Neither a route nor a cached answer grants access. A cursor names a row that the server reads again under the caller's filter. A change of session or authority discards that caller's cached answers and queued writes, not those of another installation.

The UI observes reads through a small interface implemented by the query plugin. Declared writes invalidate matching reads. A mutation result doesn't replace a server query, which may have its own ordering, filters and permissions.

One press creates one submission. If a reply is lost, the write may have happened. Hold dependent writes and check the submission where possible. Retry only when there is evidence that nothing ran. If the write committed but fetching its result failed, repeat the read alone.

## Navigation

The web router owns matching and browser history. The [navigation provider](../plugins/react/guide/web-app.md#navigation) owns return targets, guards and the identity of each visit. A return follows history only when the previous entry is known to be the requested parent. A visit ends when the address changes or its authority is replaced. Coming back to the same address does not revive permission for an old operation to redirect.

The router owns the page hierarchy. [React UI](../plugins/react-ui/guide/web.md#workspaces) fits a contiguous set of pages ending at the destination. A page may cover its parent or start a new group without changing the route tree. A wildcard contributes scoped steps to the same layout. Resizing never writes history. The design system owns the proportions, not the application.

## Interface

The pane owns the gutter. A form or part sets aside the whole box of each frame. In a reading or row flow the text sets the edge instead, so a frame can reach into the gutter without moving the text. An editor keeps the position of the row it replaces. Inside another frame, these continuations use separators rather than borrowing space again. Interaction targets can reach beyond text independently of visible borders.

The surrounding layout sets the gap between peers, including while loading. Page sections, fields, rows and messages have different rhythms. A change to one is not a change to the others.

The host renders an action descriptor and owns the pending state and failure under its key. Moving an action into an overflow menu must not start a second attempt. An interaction that needs input lives in a component, not inside the action.

A draft belongs to its caller, scope, operation, subject and purpose, not its position on screen. Changing layout must not discard it or rebase it onto newer data. Changing authority is different: work that no longer has permission cannot survive the switch.

Keyboard focus and permission to activate are separate. A blocked choice may need focus to explain the block. The same constraint limits virtualization: removing a row can lose focus, disclosure state and browser search. Pausing an on-screen notice cannot extend a server deadline. See the [accessibility requirements](../packages/ui-core/guide/accessibility.md).
