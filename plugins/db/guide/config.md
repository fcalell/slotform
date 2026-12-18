# Database config

The server picks the dialect: where the database lives in production and in dev. Both dialects are SQLite underneath, so the schema, the queries and the migrations are the
same; only the commands that reach a remote database differ.

```ts
// slotform.config.ts, a Cloudflare app
db({ databaseId: "9a619a0b-…" })

// slotform.config.ts, an app on the node target
db({ path: "./data/app.sqlite" })
```

## Dialects

The dialect follows the server: `cloudflare()` runs `d1`, `node()` runs `sqlite`. `db()` requires one
of them.

- **`d1`**: Cloudflare D1. The worker reads it through the `DB_MAIN` binding, which the plugin
  declares in the generated wrangler config. In dev, the schema is pushed into the local D1 that
  `slotform dev` serves. On deploy, the committed migrations apply to the
  remote database, then the seed. `slotform db create` makes the database and prints its id; a
  deploy refuses a `databaseId` that is still the placeholder or not a UUID.
- **`sqlite`**: a file opened with `better-sqlite3`, for a worker that runs under node. The
  runtime opens the file the `DB_FILE` env var names, and refuses a missing var by name; `path`
  is that var's dev default. `slotform dev` and the `slotform db` commands (`push`, `apply`, `seed`) use the same resolution, `DB_FILE` first and `path` otherwise ([commands](./commands.md)). Nothing is remote:
  `--remote` is refused, and a deploy runs no database step. The connection is tuned for a
  server that owns its file, with no option. Its WAL journal gives the file `-wal` and `-shm`
  siblings: back it up with them, or with SQLite's backup, never a bare copy of the main file
  while it runs. Foreign keys are enforced. The node server holds one connection per file for the
  process and closes it when it stops, after the app's own services have released, which folds the
  `-wal` back into the file. D1 manages its own.

## Options

| Option | Default | Effect |
| --- | --- | --- |
| `databaseId` | `"YOUR_D1_DATABASE_ID"` | d1: the D1 database's UUID; a deploy refuses the placeholder |
| `path` | `"./data/app.sqlite"` | sqlite: the dev database file; its directory is created on push |
| `migrations` | `"./src/migrations"` | Where `slotform db generate` writes migrations, and where deploy and tests read them |
| `binding` | `"DB_MAIN"` | d1: the binding name in the worker's env |
| `fileVar` | `"DB_FILE"` | sqlite: the env var holding the database file's path |

## Rules

- Never declare the D1 binding in a wrangler file by hand: the plugin declares it from these
  options.
- Never add `better-sqlite3` to `package.json`: the plugin depends on it and loads its own.
  `drizzle-kit` is the app's devDependency (`slotform init` and `slotform add db` write it): leave its
  range as written, since the `slotform db` commands run that copy.
- Never bump `drizzle-orm` in `package.json` by hand: it must be the plugin's copy, or the
  schema's types split into two.

The migrations directory is generated, so the app's Biome skips it (`.slotform/biome.json` carries it from the `migrations` option); nothing to exclude by hand.

**Check:** `slotform generate` exits cleanly, then `pnpm check` passes.
