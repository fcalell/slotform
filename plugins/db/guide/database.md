# The database

What the types, the command help and the errors do not say. To drop or rename anything, follow
[a destructive change](./destructive-change.md).

## Every database

- **Import Drizzle from `@slotform/db/orm`** (or `/orm/postgres`), never from `drizzle-orm`, and never move the
  `drizzle-orm` version by hand. Two versions have two sets of types that do not match.
- **Import `paginate`, `paginateWindow` and `sqlMembers` from `@slotform/db/queries`.** Pass the operation's
  database handle or its scoped transaction. For a PostgreSQL write, choose members inside the transaction
  that acts on them so the locks last until commit.
- **Never edit a migration that any database has applied.** Write another one.
- **Put `--> statement-breakpoint` between the statements of a migration you write by hand.**
- **The seed adds and updates rows, and never deletes.** With `export const prune = true`, `slotform db seed`
  also deletes the rows that left it, after review. No other command does on a database you keep.

## D1

- **Use Drizzle read builders in a query.** Selects, relational reads, counts and batches of reads made
  by that query's client work. Raw calls and batches from another client do not. This checks how a
  statement was built, not the SQL inside it. Only use trusted SQL fragments.
- **A change to a column can delete rows of other tables.** SQLite changes most columns by copying the table and
  dropping the old one, and D1 keeps foreign keys on meanwhile. Every `ON DELETE CASCADE` that points at the
  table then runs. `slotform db generate` names those tables: save their rows in a custom migration before it, and
  restore them after.

## A SQLite file

- **A query can read with raw SQL.** SQLite checks the statement when it is prepared and when it runs.
  Writes, transactions and pragmas belong in a mutation.
- **Copy the file only while the server is stopped,** or use SQLite's own backup. Recent writes sit in the
  `-wal` file beside it.
- **Read an integer past 2^53 as text,** with `cast(… as text)`. As a number, the read throws.
- **A transaction's function is synchronous.** One that returns a promise, or a query it did not run, is rolled back
  and throws.

## Full-text search on SQLite

- **Never write with `INSERT OR REPLACE` or `onConflictDoReplace`.** SQLite fires no delete trigger for the row it
  replaces, and the index keeps the old text.
- **Name the table in `reads`, not the index.** Writes declare the table.
- **Pass what a person typed through `ftsQuery`.** Raw input can be a syntax error to FTS5.
- **Leave the `-- slotform:fts` line of a migration alone.** The next `generate` reads it to know the index is
  current.

## PostgreSQL

- **Run the app as a role that owns nothing.** Apply migrations first, as the owner:
  `DATABASE_URL=<owner's URL> slotform db apply`. The server only checks them, and refuses to start if one is missing.
- **Create the app's role yourself,** and name it in a policy with `pgRole("my_app").existing()`, so no migration
  creates it.
- **Develop on a database of its own.** `slotform dev` writes the schema directly, and `apply` then refuses that
  database.
- **`slotform db check` and `slotform screens serve` need a role with `CREATEDB`.** They build a scratch database.
- **`slotform db reset` drops every schema,** those of other libraries in the same database included.
- **For row-level security, pass `true` as the last argument of `set_config`,** inside a transaction. Without it
  the setting stays on the pooled connection, and the next caller reads as this one.
- **Never hold a transaction open across a network call.** It holds one of the pool's few connections.
