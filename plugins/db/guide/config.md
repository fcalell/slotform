# Database config

`db()` names the one database the app runs on. The choice is made when files are generated: the app
loads that database's driver alone, and its schema is written in that database's own column types.

```ts
// slotform.config.ts, a Cloudflare app
db({ databaseId: "9a619a0b-…" })

// slotform.config.ts, an app on the node target
db({ dialect: "sqlite", path: "./data/app.sqlite" })
db({ dialect: "postgres", urlVar: "DATABASE_URL" })
```

## Dialects

`cloudflare()` runs D1 and takes no `dialect`. `node()` needs one, `"sqlite"` or `"postgres"`. `db()`
requires one of the two servers, and refuses an option that belongs to another database.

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

- **`postgres`**: a PostgreSQL 16 or later server, at the URL `urlVar` names ([postgres](./postgres.md)).

## Options

| Option | Default | Effect |
| --- | --- | --- |
| `databaseId` | `"YOUR_D1_DATABASE_ID"` | d1: the D1 database's UUID; a deploy refuses the placeholder |
| `dialect` | none | Under `node()`: `"sqlite"` or `"postgres"` |
| `path` | `"./data/app.sqlite"` | sqlite: the dev database file; its directory is created on push |
| `migrations` | `"./src/migrations"` | Where `slotform db generate` writes migrations, and where deploy and tests read them |
| `binding` | `"DB_MAIN"` | d1: the binding name in the worker's env |
| `fileVar` | `"DB_FILE"` | sqlite: the env var holding the database file's path |
| `urlVar` | `"DATABASE_URL"` | postgres: the env var holding the database's URL |
| `pool` | `{ max: 10, connectionTimeout: 5000, statementTimeout: 30000 }` | postgres: the connections one process holds, and in ms how long a call waits for one and how long a statement may run |

## Rules

- Never declare the D1 binding in a wrangler file by hand: the plugin declares it from these
  options.
- The driver is the app's own dependency, written by `slotform init` and `slotform add db`:
  `better-sqlite3` for a SQLite file (a devDependency on D1, where the local commands use it),
  `pg` for PostgreSQL. `slotform remove db` leaves it. `drizzle-kit` is the app's devDependency (`slotform init` and `slotform add db` write it): leave its
  range as written, since the `slotform db` commands run that copy.
- Never bump `drizzle-orm` in `package.json` by hand: it must be the plugin's copy, or the
  schema's types split into two.

The migrations directory is generated, so the app's Biome skips it (`.slotform/biome.json` carries it from the `migrations` option); nothing to exclude by hand.

**Check:** `slotform generate` exits cleanly, then `pnpm check` passes.
