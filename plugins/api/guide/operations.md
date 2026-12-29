# Operations and the worker

What the types, the hover hints and the errors do not say.

## Files the worker picks up by name

Each is optional, and `slotform generate` wires it in when it exists under `src/worker/`.

| File | Default export |
| --- | --- |
| `routes/*.ts` | None: every named export is an object of operations. Files in a subdirectory are ignored |
| `middleware.ts` | Hono middleware that runs before the database and the session are ready. Refuse cheaply here |
| `middleware.context.ts` | Hono middleware that needs them, and raw routes |
| `policy.ts` | `definePolicy(…)`: rules over every call |
| `provided.ts` | `defineProvided(…)`: operations that change while the app runs |
| `mcp.ts` | `defineMcp(…)`: what an MCP client may call |
| `queue.ts`, `scheduled.ts` | `defineQueue(…)`, `defineScheduled(…)`: Cloudflare queues and crons |

Worker code imports from the subpaths (`@slotform/api/operation`, `/schema`, `/runtime`). The package root is the
code generator and pulls Node into the worker.

## Handlers

- **Refuse before the first write.** `refuse()` tells the caller nothing was applied, so no screen refreshes.
  Thrown after a write, it hides that write.
- **Any other throw in a mutation answers `unknown`.** The client cannot tell whether it applied, never sends it
  again, and holds the caller's later writes to the same records.
- **Anything that changes state is a mutation.** A query travels as a `GET`, with its input in the URL, where
  proxies and logs keep it. Put no secret in a query's input.
- **An operation without `reads` or `writes` refreshes nothing**, and nothing warns about it.
- **A resumed stream's `run` and `after` come from the caller.** They say where to continue, never what the
  caller may read.
- **A versioned record that may not exist yet** is written with `insert … on conflict do nothing`. An upsert
  would overwrite the row someone else just made.
- **The operation revision describes its contract, not the record.** For a replacement, declare one target
  in `records` and name the required input string with `revisionField`. Check the observed revision in the
  same update or delete as the target and owner. Refuse a changed record with `conflict`. Return
  `committed(result, revision)` with the revision from that conditional write, never from a later read.
- **A selection's read and its mutation build their filter with one function.** Otherwise the person approves a
  count of other rows than the ones acted on.

## Raw routes

- **Put a raw route under a prefix the worker owns** (`/rpc` unless `prefix` says otherwise). The dev server and
  the deploy send any other path to the web client.
- **Call `isForbiddenOrigin(c)` first in every raw route that changes state.** The operations are safe from
  cross-site forms because they accept only JSON. A raw route has no such guard.
- **Export the middleware as it is.** The worker recognises it by its two parameters, so a wrapper with fewer is
  taken for something else.
- **Middleware never imports a route file**, and takes `WorkerContext` with `import type`. Both would import
  themselves in a circle through `.slotform/operations.ts`.

## Jobs

- **A job acts as the app.** It has no user, and no middleware, scope or policy stands between it and the whole
  database. Check inside the job what it may touch.
- **A queue delivers at least once.** Write a job that can run twice, and `ack()` each message as it succeeds: a
  throw sends back every message not yet acknowledged.
- **A cron that throws is not retried.** The next tick is the retry.

## MCP

- **An MCP call has no cookie.** An operation that forwards `reqHeaders` to Better Auth finds no session there.
  Use `context.user`, and `inviteMember` to invite.
- **`worker.mcp` trusts the identity you pass.** The listener in front of it is yours to authenticate.

## An adapter of your own

A plugin can expose operations to something other than the client and MCP. It declares the adapter's name and options
on `Adapters` of `@slotform/api/operation`, and an operation then takes them in `expose`. The hint on `Adapters`
shows how.

- **Bring the declaration into the app's program.** Contribute a type-only import of the module that holds it to
  `api.slots.workerImports`. Without it, the app's `expose` does not know the adapter.
- **`worker.callAs` trusts the identity you pass,** as `worker.mcp` does. Whoever is at the other end is yours to
  authenticate.
- **`worker.exposed` asks nobody's permission.** It lists every operation exposed to the adapter, also those the
  policy hides from a caller. The call itself is still decided.
- **Send the `revision` you read with the descriptor.** A call without one is made against the operation as it is now,
  and never refused as stale.
- **A changed option is not a changed contract.** The options are not part of the revision, so read them again when the
  app starts again.

## Generated clients

- **`SCHEMA` is for making calls, not for rendering forms.** It carries operation metadata and query input
  schemas, not mutation inputs, outputs or decisions. Share browser-safe validation rules with an editor
  directly. For a full descriptor use discovery, or `worker.exposed` in a trusted adapter. The generated
  revision still covers the full contract.

## Clients outside the app

- **An app that uses another app's server** (`api({ server })`) needs its own origin in that server's
  `app.origins`. After the server's operations change, generate the server first, then the client.
- **`minNativeBuild` is a courtesy, not a security control.** The caller states its own build number.
