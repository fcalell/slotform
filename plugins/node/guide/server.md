# The Node server

What the types, the hover hints and the errors do not say.

## In production

- **Never set `SLOTFORM_DEV`.** It opens the server to development origins and skips the migrations.
- **A proxy in front passes the `Host` header through.** Any host that is not one of the app's origins, or the
  address the server is bound to, gets `421`.
- **`node({ host: "127.0.0.1" })` lets the local origins in `app.origins` count in production.** The `HOST` variable
  moves only the address, not that list.
- **Run `slotform build` on the platform of the server,** unless the host brings the native packages.
  `dist/server/` carries the build machine's `better-sqlite3` binary.
- **A package named in `hostPackages` is left out of `dist/server/`,** so the output is the same on every machine. The
  host installs it, at the version the app has, in a `node_modules` in the bundle's folder or one above it.
  `NODE_PATH` does not count.
- **The bundle applies the committed migrations to a SQLite file and runs no seed.** On PostgreSQL it only
  [checks them](../../db/guide/database.md#postgresql).
- **Keep your own files out of `public/assets/`.** Everything there is cached for a year.
- **A raw route that takes a large body names its path in `bounds.streamed`.** A body over `bounds.body` is refused
  before any route runs, and one sent without a length is read whole to count it. On a path named there neither
  happens: the route reads the body as it arrives and refuses what is too much.

## Without a port

`node({ listen: false })` runs the services and the boot tasks, and opens no port. The app is spoken to by a service,
over standard input for example, which calls operations with `callAs`.

- **Standard output belongs to the app.** The server's own lines and everything written with `console` go to standard
  error.
- **The process stops when nothing keeps it alive,** in the same order as on `SIGTERM`. A service that reads standard
  input keeps it alive until the input ends.
- **`http` and `ws` throw when a service reads them.**

## What the bundle can follow

The bundle is one file, so code that finds another file by a path beside it works from source and breaks in
production. The build follows only these, written literally:

- a thread: `new Worker(new URL("./scan.ts", import.meta.url))`;
- a directory of modules: `loadModules(new URL("../jobs/", import.meta.url))`;
- a tool run by hand: each file in `src/bin/` becomes `dist/server/bin/<name>.mjs`.

## Services

Each file directly in `src/server/services/` default-exports a `defineService(…)`.

- **`start` runs in file-name order.** Work that needs another service goes in `ready`.
- **No request is answered until every `start` and `ready` returns.** Start a loop there without awaiting it.
- **Catch errors inside a timer.** An uncaught one ends the process.
- **Call `jobContext()` for each unit of work,** not once at boot. It has no user: the service acts as the app, on
  the whole database.

## Sockets and mounted routes

- **`broadcast` reaches everyone in the channel.** Send one person's data with `conn.send`.
- **A channel without `admit` lets in anyone who is signed in.**
- **Access you end by deleting a row yourself reaches an open socket within 30 seconds.** Call `ws.retire(…)` to
  end it at once.
- **`http.mount` puts no guard on the route.** Answer `401` when `http.session(request)` is null, and change
  nothing on a `GET`: a link on another site can make one with the person's cookie.
- **Do not mount under `/rpc` or `/api/auth`.** A mount is matched first and would hide the API.
