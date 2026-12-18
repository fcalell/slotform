# Database commands

Two paths carry a schema into a database. In dev, `slotform dev` pushes `src/schema/index.ts`
straight into the local database at start and on every schema save, so a change is live with no
migration and no restart. Everywhere else (the deployed database) is built
from the committed migrations in `src/migrations/`, which `slotform db generate` writes. So a
schema change is done only when its migration is generated and committed.

`push`, `generate` and `check` run the app's `drizzle-kit`
([config](./config.md#rules)), never one from `PATH`.

| Command | Run it when |
| --- | --- |
| `slotform db generate` | The schema changed: it writes the next migration (`.sql` plus drizzle's `meta/` snapshot) from the diff, or prints that nothing changed |
| `slotform db generate --custom --name <n>` | A migration the schema cannot express: a backfill, a data fix, SQL no table declares. It writes an empty `.sql` (and its `meta/` entry) for you to fill |
| `slotform db check` | Before committing a schema change; deploy runs the same checks. Page: [migration safety](./migration-safety.md) |
| `slotform db push` | The local database lags the schema outside `slotform dev` |
| `slotform db apply` | Applying the committed migrations to the local database. On sqlite it prints what it applied, or that the database is current |
| `slotform db status [--remote]` | Which migrations a database has applied and which are pending; on sqlite it refuses a database whose history is not a prefix of `src/migrations/` |
| `slotform db apply --remote` | Applying them to the deployed D1 by hand; deploy does it on its own |
| `slotform db seed [--remote] [--approve <digest>]` | Re-running the seed, and the only way `prune` deletes from a kept database. Page: [seed](./seed.md) |
| `slotform db create [--name <n>]` | d1, once: creates the D1 database (named after the app's directory by default) and prints the `databaseId` to set |
| `slotform db reset [--approve <digest>]` | The local database is in a state a push cannot fix. On sqlite it deletes the one file (with its `-wal` and `-shm`); on d1 it drops every object of the local D1 and leaves the rest of the local worker state. It prints what it removes and asks first; without a terminal it needs the digest it printed. The next `slotform dev` recreates the database |

## Which sqlite file

On the sqlite dialect `push`, the local `apply` and `seed` work on the file the node server would
open: the `DB_FILE` env var (`fileVar` renames it) when it is set, else `db({ path })`, relative
to the project root. `DB_FILE=./scratch.sqlite slotform db apply` migrates the scratch copy and
leaves the dev database alone; each command prints the file it uses. `generate` and `check` touch
no database. `slotform dev` follows the same rule, so a `DB_FILE` exported in the shell is the file
its server, its schema push and its seed all use.

## How a sqlite database migrates

`slotform db apply`, the scratch database of `slotform screens` and the node server at boot share one
runner. It reads the journal and every `.sql` it lists as one ordered set, and refuses a missing
journal, a missing, empty or unlisted file, or entries out of order. It takes the database's write
lock before reading what was applied, so a second process waits (five seconds, then refuses with
nothing changed) and finds the work done instead of replaying it. The applied history must be a
prefix of the set: a migration edited after it applied, or a database migrated by another
release, refuses before any change. All pending migrations apply in one transaction with foreign
keys off, as SQLite's table rebuild needs, and `PRAGMA foreign_key_check` runs before commit: an
interruption or a failure leaves the database as it was. `@slotform/db/migrations` exports the
runner and `inspectSqliteMigrations`, which reads the same state without writing.

## On deploy

On the d1 dialect, `slotform deploy` refuses to start when `slotform db check` would fail or the
`databaseId` is not a real one, lists the committed migrations for confirmation, applies the
pending ones to the remote database, then upserts the seed, all before the new worker goes live. It never
generates a migration: only committed `.sql` files apply.

## Rules

- Commit `src/migrations/` whole, `meta/` included: `slotform db check` diffs its snapshots.
- Never edit or delete a migration that has shipped; change the schema and generate the next
  one. Before it ships, a generated migration takes added statements only (a backfill, the
  marker in [migration safety](./migration-safety.md)), never edits to its generated DDL.
- Never create a migration file by hand or run `drizzle-kit` directly: `slotform db generate` writes
  it with the config the plugin builds. Hand-written SQL goes into the empty file `generate
  --custom` made, which `apply` and deploy run in order with the rest; put
  `--> statement-breakpoint` between statements, and fill it before applying, since an empty
  one fails. A full-text index is declared, not written: [full-text search](./fts.md).
- `slotform db generate` never asks whether a column or table is a rename: one added while another
  of the same table is dropped is written as an add and a drop, never an in-place rename (the
  live worker still reads the old name). Expand first, backfill, contract later:
  [make a destructive change](./destructive-change.md). A drizzle-kit failure (a schema that
  does not load, a missing driver) fails the command with its message; "No schema changes
  detected" means the diff is empty.
- `slotform db create` and `--remote` need `wrangler login`.

**Check:** `slotform db check` passes.
