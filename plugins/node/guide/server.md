# Node server

`node()` runs the app as one long-running Node process in place of Cloudflare Workers. The process
serves the API worker, a WebSocket endpoint at `/ws`, your background services and, with `vite()`,
the built web client from `dist/client` with every other `GET` answered by its `index.html`. It needs `api()`
and Node 24.14 or newer.

```ts
// slotform.config.ts
import { node } from "@slotform/node";

plugins: [
  node({ port: 8788 }),
  db({ dialect: "sqlite", path: "./data/app.sqlite" }),
  api(),
  // ...
],
```

| Option | Default | Effect |
| --- | --- | --- |
| `port` | `8788` | The listen port. The `PORT` env var overrides it in production |
| `host` | every interface | The bind address. A loopback address (`127.0.0.1`) makes the local origins of `app.origins` the production allow-list. The `HOST` env var overrides it in production |
| `listeners` | none | Further ports, each serving one origin of its own (below) |
| `bounds.body` | 16 MiB | A request body over it answers 413 |
| `bounds.frame` | 1 MiB | A WebSocket frame over it closes its socket |
| `bounds.drain` | 10 s | How long a stop may take to drain: the running requests get up to it, and the releases run within what is left. A service's `drain(bound)` replaces it ([services](services.md#the-context)) |

## Hosts and listeners

Every request, the client's files, the worker's paths and `/ws` alike, gets 421 unless its Host is
one of the app's origins (`app.domain`, `app.origins`) or the bound address itself
(`127.0.0.1:8788` under `host: "127.0.0.1"`); under `pnpm dev` a loopback name or an IP address
passes too. A proxy in front passes the Host through.

A further listener serves one more origin, a proxy's named address beside the loopback port, say:

```ts
node({
  port: 8788,
  host: "127.0.0.1",
  listeners: { network: { port: 8789, host: "127.0.0.1", originVar: "NETWORK_ORIGIN" } },
}),
```

The server reads its origin (`https://app.example.com`) from `originVar` on each request, so
setting `process.env.NETWORK_ORIGIN` moves it live; unset, the listener refuses everything. It
admits that origin's Host alone, the worker's env there carries `SLOTFORM_LISTENER` (`"network"`) and
`SLOTFORM_ORIGIN`, and auth signs in at that origin.

## Moving from Cloudflare

Replace `cloudflare()` with `node()`, and the database's `databaseId` with `dialect: "sqlite"` and a `path`. Remove a root `wrangler.toml` and `.dev.vars`; neither is read.

## Env

The worker's `env` is `process.env`, and `context.env` is untyped (`unknown`) in a handler. Every var a plugin declares is checked when the server starts, before it
opens the port or starts a service, together with each plugin's readiness (a sign-in method whose
delivery callback is missing): any problem stops the boot with one message listing them all
(`slotform node: failed to start: the server is not ready: - Missing env var: AUTH_SECRET ...`).
`slotform build` reads the same plugin readiness from a bundle of the worker and fails
when a delivery callback is missing.

What a production process needs, by the plugin that declares it (a renamed var, `fileVar`,
`secretVar` or `appUrlVar`, replaces its default name):

| Plugin | Var | Needed | Rule |
| --- | --- | --- | --- |
| `db()` | `DB_FILE` | always | The database file's path. `path` is only its dev default, and `slotform db` commands read the same var (see the `db` plugin's `commands.md`) |
| `auth()` | `AUTH_SECRET` | always | At least 32 characters; signs sessions |
| `auth()` | `APP_URL` | always | The app's public origin as a URL (`https://app.example.com`); it is the sign-in links' and cookies' origin, and `SLOTFORM_DEV` with a non-local `APP_URL` refuses to start |
| `auth({ socialProviders })` | `<PROVIDER>_CLIENT_ID`, `<PROVIDER>_CLIENT_SECRET` | per enabled provider | e.g. `GOOGLE_CLIENT_ID` |
| `api({ env })` | the names listed | as declared | Your own vars; each is required |
| `node({ listeners })` | each listener's `originVar` | per listener | Its origin; unset, that listener refuses everything (above) |

- Under `slotform dev` each declared var the shell leaves unset gets its dev default, with
  `SLOTFORM_DEV=1`. In production set each one yourself, and never `SLOTFORM_DEV`.
- Cloudflare bindings do not exist here: a feature backed by one (auth's rate limiters) skips
  itself.

## Caching

A file under `/assets/` carries its content's hash in its name, so it is kept for a year and never
asked for again; one that is gone answers 404. Every other file, the page itself included, is
checked with the server each time (`no-cache`), so a deploy shows at the next load. Keep a file of
your own in `public/` outside `public/assets/`: its name does not change with its content.

## Framing

The web client's files carry `frame-ancestors 'none'` and `X-Frame-Options: DENY`: a Slotform app is
never framed.

## Dev

`slotform dev` runs `node --watch .slotform/server.ts` on the port. With `vite()` in the config, the dev
server proxies the worker's paths (`/rpc`, `/api/auth`) and `/ws` to it, so the browser stays on
one origin as in production.

## Production

`PORT` and `HOST` set where the process listens, over `port` and `host`, with no rebuild (a `PORT`
that is not a port number stops the boot); `slotform dev` ignores both. `HOST` moves the bind
address only: the origins baked from a loopback `host` stay.

```bash
pnpm build                       # builds dist/client
DB_FILE=/var/lib/my-app/app.sqlite AUTH_SECRET=… APP_URL=https://example.com node .slotform/server.ts
```

Run `node .slotform/server.ts` from the app's root under your process manager; it first applies the
committed migrations to `DB_FILE`. Node strips the types, so there is no compile step, but
the box needs the project and its dependencies, a `link:` dependency's checkout included.
`slotform deploy` ships nothing here; to ship a directory, [bundle it](bundle.md).

## Start and stop

The process starts in one order, and a failure at any step releases what the earlier steps acquired,
closes every listener and exits 1 naming the step:

1. Load the worker and the services (importing them opens nothing).
2. Check the environment (`environment env: the environment is incomplete ...`, or a bad `PORT`).
3. Bind every listener, the further ones first, with admission closed (`bind port 8788: listen
   EADDRINUSE ...`). A port collision therefore fails before any migration runs.
4. Run the boot prerequisites, the committed migrations first (`prerequisite db-migrate: ...`), or on PostgreSQL the check
   that they are applied (`prerequisite db-schema: ...`).
5. Start the services, then their `ready` (`service <name>: ...`).
6. Admit requests and log `slotform node: listening on`.

`SIGINT` and `SIGTERM`, also during the start, stop it once: admission closes (a new request
answers 503), the requests already running get up to the drain bound (`bounds.drain`, or a
service's `drain`) to finish, the sockets close, the services' deferred releases run in reverse
within what is left of that bound, and the listeners close. A failed release is logged and the
process exits 1. In code, `startNodeServer(options)` resolves to `{ stop }` once the server
admits work or rejects with a `NodeStartError` (`phase`, `subject`) after releasing everything; it
never exits the process. `runNodeServer`, which the generated `.slotform/server.ts` calls, adds the
signals and the exit code.

## Rules

- Never import a Cloudflare binding type or `cloudflare:*` module in worker code that runs here.
- Keep every file the server loads erasable TypeScript, since Node strips the types: no enums, no
  parameter properties, no `namespace`, and every relative import that is not type-only names its
  file (`./types.ts`, `../schema/index.ts`), never `./types` or a directory.
- Reach the app only at an origin on its CORS list (`app.domain`, `app.origins`) or a listener's:
  The `/ws` socket refuses a page served from any other ([who is connected](channels.md#who-is-connected)).
- Keep `.slotform/` in production: it holds the server entry, generated by `slotform build`.

**Check:** `slotform generate`, then `pnpm check` passes, and `pnpm dev` logs
`slotform node: listening on`.
