# Slotform architecture

The boundaries and trade-offs that are hard to see in the source.

## Plugins and the CLI

- **Values cross between plugins only through slots.** The CLI resolves the graph and does not know what a feature means. State shared any other way is invisible to the graph, so nothing orders it.
- **Order never matters.** The CLI derives the plugins' order from what they require, never from the array in the config.
- **Plugins own their implementation libraries.** A peer is a runtime or contract the app shares with a plugin. During init and add, the CLI reads manifests before importing plugins, installs missing required peers in a temporary project and validates the result. It keeps the app's existing choices rather than silently changing them.
- **Optional integrations cost nothing.** A contribution to a plugin the app does not configure does nothing. A plugin reaches an optional one by a type-only import, so an app without it never installs it.
- **Generated files belong to Slotform, scaffolds to the app.** A scaffold is created once. After that the CLI changes it only through the scaffold's own amendment, which adds what a new plugin needs.
- **Generated output is whole or refused.** Files are staged and published together, and commands refuse an interrupted set, because half-written output looks like an application bug.
- **A linked checkout and a packaged install fail differently.** A linked app can hold two copies of one plugin, and then a contribution never reaches its reader. Only a packed install shows a file missing from a package. The release check runs both.

## Targets

- **Workers and Node share contracts, not lifetimes.** A Worker has no live hub and reads authority on each request. A Node process holds connections, so it also has to end them.
- **On Node, listening is a part the server is given.** Services, boot tasks and the ordered stop do not know whether there is a port, so an app without one keeps all three. What needs a port fails by name.
- **The target is chosen at generation.** Generated code has no branch on it, and an app loads one database driver.
- **SQLite is Node's own.** No compiled package reaches an app, so its build is the same on every machine. The cost is a small connection of ours under Drizzle's session, until Slotform moves to a Drizzle that drives `node:sqlite` itself. drizzle-kit reads a database through that connection too.
- **A PostgreSQL server never changes its schema to start.** It compares migrations and refuses, so the app's role needs no right to alter tables. A SQLite file has one owner, and the server migrates it at boot.
- **On the phone the app owns its components and its answer to an outdated build.** Slotform generates the configuration, the route types and the entry, and has no native component library.

## Operations

- **One executor runs every call,** whether it comes from the client, MCP, the CLI, an adapter a plugin adds or the server itself, so policy, validation and outcomes cannot differ by path. The cost is one shared set of outcomes: an error specific to a transport is not part of the contract.
- **An adapter reads only its own exposure.** The descriptor it gets holds its options and names no other adapter, so what one plugin declares never reaches another plugin's callers.
- **A call names the contract it was made against.** If the operation changed since, the call is refused as stale instead of being guessed at.
- **A versioned write returns the revision its own statement made.** A revision read back afterwards could belong to someone else's write.
- **A query's database handle refuses writes.** A write through any other handle is the app's to prevent.

## Identity and access

- **Identity comes only from the presented credential,** past Better Auth's cookie cache, which can outlive a revoked session.
- **Limits are decided inside the write.** The device limit and an organization's last owner are conditions of the statement or its transaction, so they hold across processes and isolates.
- **Lost access is announced only in the process that ended it.** A Node server therefore also rechecks its open sockets on a timer, and another server's socket closes at the next check, not at once.
- **A build runs the built worker** to ask whether every sign-in method can deliver its messages. This costs seconds on each build and stops a deploy that nobody could sign in to.

## Reads and scope

- **The route sets the scope, and each call carries it in its input,** so it is also part of the cache key. A visible route or a cached answer is never an authorization check.
- **UI core knows no query library.** Its hooks observe through a port that the query plugin implements, so the library can be replaced in one place. The cost is a contract both sides must keep.
- **Declared reads and writes drive refresh.** A mutation refreshes the queries its writes meet. The client never writes a mutation's result into a query, so the server stays the one source of what changed.
- **The client's answers belong to one caller.** When the session, the account or the authority changes, every answer and waiting write goes with it. An app that speaks to several installations at once has one caller on each, and only that one's go.
- **A cursor is a row's id.** The next page reads that row again under the caller's own filter, so no value the caller may not read leaves the server.

## Interface

- **An act is a descriptor and a component draws it.** A row, a menu and a button take the same act, so its host can place it, fold it and say its outcome.
- **An act's attempt belongs to its host, under the act's key.** Pending work and a failure survive reordering and folding into a menu.
- **An act asks nothing.** The app draws what has to be asked as a component, which reads its own data, and the act in it runs when it is pressed.
- **A selection can stand for a query, not only the rows on screen.** The server counts its members, and the act is refused when they are no longer the ones reviewed.
- **No whole-view transitions.** They block input while a snapshot animates.
