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

## Clients outside the app

- **An app that uses another app's server** (`api({ server })`) needs its own origin in that server's
  `app.origins`. After the server's operations change, generate the server first, then the client.
- **`minNativeBuild` is a courtesy, not a security control.** The caller states its own build number.
