# API options

`api()` in `slotform.config.ts` serves the operations under `src/worker/routes/` from the worker.
The worker exists from the moment `api()` is configured, answering no operation until the first
route file; only a client of another app's server (`server`, below) owns none.
Its CORS allow-list is no option of its own: it derives from `app.domain` and `app.origins`
(`node_modules/@slotform/cli/guide/config.md`), plus, on a request a deploy target's listener
names an origin for (`SLOTFORM_ORIGIN` on the env, the node target's further listeners), that
origin.

| Option | Default | What it sets |
| --- | --- | --- |
| `prefix` | `"/rpc"` | The path the RPC handler is mounted under; starts with `/` |
| `env` | `[]` | The env vars your own worker code reads, each `{ name, devDefault, validate? }` |
| `entities` | `[]` | The names of state your app keeps outside the database, for `reads` / `writes` to type |
| `server` | none | A client app: the path from this app's root to the Slotform app it talks to (`"../server"`), for a web or native app that owns no worker. See [A client of another app's server](#a-client-of-another-apps-server) |
| `minNativeBuild` | none | The oldest native build per platform (`{ ios, android }`, each `0` by default) the RPC endpoint serves; below it a phone gets `426`. See the Expo guide `version-gate.md` (`node_modules/@slotform/expo/guide/version-gate.md`) |

## Env vars

Declare every var your worker code reads in `env`, never by hand in `.dev.vars` or
`wrangler.toml`:

```ts
api({ env: [{ name: "RESEND_API_KEY", devDefault: "re_dev", validate: { minLength: 8 } }] }),
```

A declared var joins the ones plugins declare: the deploy target gives it its dev default under
`slotform dev` (cloudflare's `.dev.vars`, node's process env), `context.env` types it (Cloudflare's
generated `Env`; on node, exactly the declared names as strings), and the worker
asserts it on its first request and refuses to serve when it fails.

| `validate` hint | Refuses |
| --- | --- |
| (always) | a missing or empty value |
| `minLength: n` | a value shorter than `n` |
| `url: true` | a value that is not a URL |
| `devLocalhost: true` | under `SLOTFORM_DEV`, a URL whose host is not local: the sign of a deploy that shipped dev settings |

## Rules

- A `devDefault` satisfies its own `validate` hints, or a fresh project refuses to serve.
- A name a plugin already declares (auth's `AUTH_SECRET`, `APP_URL`) is an error: read the
  plugin's var instead of declaring it again.

**Check:** `pnpm check` passes, and `pnpm dev` serves with the var at its dev default.

## Entities

`query({ reads })` and `mutation({ writes })` types its names from the entities plugins declare: the Drizzle
schema's exports and auth's tables, so a table's name is already an entity. State kept anywhere
else (files, a repo, a remote service) has no table, so name it in `entities`:

```ts
api({ entities: ["settings", "repos"] }),
```

Then `mutation({ auth: true, writes: ["settings"] })` types, and a screen that reads
`settings` redraws after it. A name may contain letters, digits, `_`, `.` and `-`; a bad name
fails `slotform generate`. A name a plugin already declares (a table) is an error: use the table's
name as it is. With no database and no auth, the names you list are the whole vocabulary, so
`reads` and `writes` take only them.

**Check:** `pnpm check` passes, and a `writes` name outside the vocabulary is a type error.

## A client of another app's server

A web or native app that only talks to a server another Slotform app runs names it with `server`.
It owns no worker, so it carries no `db()`, `auth()` or deploy target, and `api()` then requires
none:

```ts
// slotform.config.ts
plugins: [vite(), react(), reactUi(), api({ server: "../server" })],      // web
plugins: [expo({ scheme: "acme" }), api({ server: "../server" }), query()], // native
```

`slotform generate` writes, in the client app, `.slotform/schema.ts` (a copy of the server's, so a `Form`
derives its fields from the server's operations and a write invalidates the entities the server
names) and `.slotform/server.ts`, which exports the server's `AppRouter` type. The client is typed by it
(`createClient<AppRouter>({ url, schema: SCHEMA })`, `SCHEMA` from `.slotform/schema.ts`, [the client page](./client.md)) and its `url` is the server's
address, which the app owns. Generate fails, naming the fix, when the server app has not generated
its `.slotform/schema.ts`, `.slotform/server.json` or router declaration (run `slotform generate` there
first, and again after its operations change), and when this app has routable files under
`src/worker/routes`. `slotform dev` copies the schema again when the server's changes.

A web client calls the server cross-origin, so the server's `app.origins` lists this app's origin.

**Check:** `pnpm check` passes, and an operation the server does not have is a type error on the client.
