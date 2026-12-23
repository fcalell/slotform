# PostgreSQL

`db({ dialect: "postgres" })` runs the app on a PostgreSQL 16 or later server. Boot refuses an older one.

```ts
// slotform.config.ts
plugins: [node(), db({ dialect: "postgres", urlVar: "DATABASE_URL" }), api()],

// src/schema/index.ts
import { pgPolicy, pgRole, pgTable, sql, text, timestamp } from "@slotform/db/orm/postgres";

export * from "@slotform/auth/schema/postgres"; // with auth()

export const app = pgRole("my_app").existing();

export const notes = pgTable(
  "notes",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  () => [pgPolicy("own", { to: app, using: sql`owner = current_setting('app.user_id', true)` })],
);
```

Import every Drizzle piece from `@slotform/db/orm/postgres`, never from `drizzle-orm`. The full-text
helpers (`ftsTable`, `match`) are SQLite's: a schema that uses one is refused.

## The URL

`postgres://role:password@host/database`, or `postgres://role@/database?host=/run/postgresql` for a Unix
socket, where peer authentication needs no password. The URL stays on the server: no error, log or
generated file carries it; a message names the role, the database and the server.

## Roles and provisioning

The server never changes the schema. When it starts it compares the applied migrations with the app's
and refuses, with the cause, a database it cannot reach, one that lacks a migration, and one that
followed another history. Apply them first, as the role that owns the schema:

```bash
DATABASE_URL=postgres://owner@/my_app?host=/run/postgresql slotform db apply
```

`applyPostgresMigrations(url, folder)` from `@slotform/db/migrations/postgres` does the same in your own
provisioning, and `inspectPostgresMigrations(url, folder)` only reads. Two at once take turns, and a
migration that fails leaves nothing behind. The history is the table `drizzle.__drizzle_migrations`,
which every role may read and only its owner may write. Run the app as a role that owns nothing, with
the grants your provisioning gives it; declare a role your policies name with `pgRole(name).existing()`,
so no migration creates it.

Slotform manages what `src/schema` exports. A schema another library keeps in the same database (a job
queue's) is left alone by `push`, `generate` and `apply`. `slotform db reset` is the exception: it drops
every schema of the database, and lists them first.

## Queries and transactions

A query's `context.db` reads inside a read-only transaction, so PostgreSQL refuses a write however it is
made. A mutation's is the whole database; open a short transaction for what must hold together, and pass
`tx` on explicitly:

```ts
await context.db.transaction(async (tx) => {
  await tx.execute(sql`select set_config('app.user_id', ${context.user.id}, true)`);
  await tx.insert(notes).values(note);
  await jobs.send("index", { id: note.id }, { db: fromDrizzle(tx, sql) });
});
```

The `true` of `set_config` keeps the setting inside the transaction, so the next caller of that pooled
connection never sees it. `Database<typeof schema>` from `/orm/postgres` types `context.db` and `tx` alike.
`chosen` locks the rows it reads, so it runs inside a transaction
(`node_modules/@slotform/api/guide/utilities.md`).

## Connections

Each process holds one pool per database, opened before your services start and closed after they have
released. A call that finds no free connection within `connectionTimeout` fails with a
`DatabaseRefused` whose `reason` is `"pool"`; never hold a transaction open across a network call. A
process of yours outside the server makes its own with `createClient(url, schema, bounds)` and ends it
with `closeClients()`, both from `@slotform/db/postgres`.

## Commands

The commands are the same as on SQLite ([commands](./commands.md)), against the database `urlVar` names
and no other.

- `slotform dev` and `slotform db push` write the schema straight into it. A pushed database follows no
  migration, so `apply` refuses it until `slotform db reset` empties it: develop on a database of its own.
- `slotform db check` and `slotform screens serve` build a scratch database beside it and drop it when
  they end; the role needs `CREATEDB`.
- `slotform deploy` runs no database step, and `--remote` and `slotform db create` are D1's.

**Check:** `slotform db status` prints `Pending: none`, and the server starts as the app's role.
