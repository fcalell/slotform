# Services

A service is code that runs for the life of the Node server: a watcher, a queue consumer, a
WebSocket channel, an HTTP surface outside the API. Each is a file in `src/server/services/`
default-exporting `defineService` from `@slotform/node/server`. The generated
`src/server/services/index.ts` lists them; never edit it.

```ts
// src/server/services/board-watcher.ts
import { defineService } from "@slotform/node/server";
import { board } from "../../shared/channels.ts";

export default defineService({
  name: "board-watcher",
  start({ log, ws, http, defer }) {
    const channel = ws.channel(board, {
      onSubscribe(conn) {
        conn.send("snapshot", { cards: [] });
      },
    });
    const timer = setInterval(() => channel.broadcast("tick", { at: Date.now() }), 5000);
    defer(() => clearInterval(timer));
    log.info("watching");
  },
});
```

`start` runs after every listener is bound and the boot prerequisites (the migrations) have run, but
before the server admits a request: until then every request answers 503. Services start one after
another: the services plugins add, then yours in file-name order. Hand each resource to `defer` the
moment it exists: on shutdown, or when a later step of the start fails, every deferred release runs
once, in reverse order, even for a service whose own `start` threw halfway. A `start` that throws
stops the start: what was acquired is released, the listeners close and the process exits 1 with
`slotform node: failed to start: service <name>: ...`.

## Order: `start` then `ready`

That is the only order, so a `start` must not rely on another service having started:
`notifications.ts` starts before `jobs.ts`, and a `start` that enqueues a job would run before the runner
that takes it exists. Work that needs the other services goes in `ready`: it runs for every
service, in the same file-name order, once every `start` has resolved, and still before the server
admits a request.

```ts
export default defineService({
  name: "notifications",
  start({ log }) {
    // Own state only: open the watcher, load what this service keeps.
  },
  async ready() {
    // Every service has started: enqueue, read what another service loaded, broadcast.
    await enqueue("notifications", { reason: "boot" });
  },
});
```

`ready` takes the same context as `start`; what it defers is released before anything a `start`
deferred. A `ready` that throws fails the start like a `start`. Keep `ready` short (it holds admission):
enqueue the work and return. Two `ready`s still run in file-name order, so one `ready` must not
wait on another's.

## The context

| Field | Is |
| --- | --- |
| `log` | `info(message)` and `error(message)` |
| `ws` | The WebSocket hub: `ws.channel(def, handlers)` registers a channel ([channels](channels.md)) and answers its `broadcast(type, payload)`; `ws.retire(loss)` ends the connections a lost authority matches ([channels](channels.md)) |
| `http.mount(prefix, handler)` | Routes every request under `prefix` to a fetch-style `handler(request)`, ahead of the worker and the web client. The longest prefix wins |
| `http.session(request)` | The `{ user, session }` the request holds, by `/ws`'s rule ([who is connected](channels.md#who-is-connected)); `null` when there is none, it is refused, or the app has no `auth()` |
| `http.port` | The listen port |
| `jobContext()` | The app's job context (`db`, `env`, the `auth` runtime, `tenancy`), the one a Cloudflare queue handler gets (the `api` plugin's `background.md`, "The context"), built afresh on each call; `null` in a client of another app's server (`api({ server })`), which owns no worker |
| `call(name, input, { context })` | Runs one of the app's operations by its dotted name, through the same discovery, validation, policy and outcome a request gets, as the caller in `context` (a stored request's caller, or `jobContext()`); for a call the service holds by name, such as one approved later. `null` without a worker |
| `mcp(request, identity)` | Serves one MCP request to a caller this service established on a listener of its own, such as an agent's socket, with the app's tools and policy (the `api` plugin's `mcp.md`); `null` when the app has no worker, and it throws when the app has no `src/worker/mcp.ts` |
| `signal` | An `AbortSignal` that aborts when the server stops, including during this service's own `start`: pass it to a long wait or a fetch |
| `drain(bound)` | Sets the stop's drain bound: `bound()` (milliseconds) is read when the stop begins, the running requests get up to it, and the releases run within what is left. The longest bound any service sets replaces `bounds.drain`; for a bound the app reads at run time, such as its own setting |
| `defer(release)` | Hands a release (a timer, a watcher, a connection) to the server as soon as it is acquired. A stop calls it with `left`, the milliseconds left of the drain bound: a release that waits on work (a queue it drains) waits no longer than that |

## Writing to the database

A service that writes rows outside a request (an importer, a crawler, a sync loop) takes the
database from `jobContext()`. It opens no database of its own and calls no procedure of the app over
HTTP.

```ts
// src/server/services/importer.ts
import { defineService } from "@slotform/node/server";
import { items } from "../../schema/index.ts";

export default defineService({
  name: "importer",
  start({ log, jobContext, defer }) {
    const tick = async () => {
      try {
        const { db } = await jobContext();
        await db.insert(items).values(await fetchPage()).onConflictDoNothing();
      } catch (error) {
        log.error(`import failed: ${String(error)}`);
      }
    };
    void tick();
    const timer = setInterval(() => void tick(), 60_000);
    defer(() => clearInterval(timer));
  },
});
```

Call `jobContext()` once per unit of work (a tick, a batch), never once at boot: each call builds the
context as a job's is built, and the plugins keep their costly parts themselves. Catch each tick's
error: a throw from a timer callback ends the process, and under `pnpm dev` the schema push runs
after the server listens, so the first tick on a fresh database finds no tables and the next one
retries. `start` and `ready` hold admission, so start the loop in either and return without
awaiting it. The context has no session: the service acts as the app, so check what the work may
touch in the service.

## Rules

- One service per file, flat in `src/server/services/`: a subdirectory, `index.ts`, `*.test.ts`
  and `*.d.ts` are ignored.
- Code that needs a service imports its module; nothing is passed through a context.
- Database work goes through `jobContext()`, once per unit of work; a service opens no database of
  its own.
- A mount prefix starts with `/`, is not `/`, and has no trailing `/`; never mount under a worker
  path (`/rpc`, `/api/auth`) or `/ws`.
- Defer the release of everything `start` and `ready` acquire, as soon as it is acquired: a timer, a
  watcher, a connection.
- A service that runs what a directory holds (a job runner over `jobs/*.ts`) lists it with
  `loadModules`, never `readdir`, and starts a thread as `new Worker(new URL("./x.ts",
  import.meta.url))`: the bundle follows only those ([files the build follows](bundle.md#files-the-build-follows)).

**Check:** `slotform generate`, then `pnpm check` passes, and `pnpm dev` logs
`service <name>: started` for each service, then `service <name>: ready` for each with a `ready`.
