# Schema

The app's tables are Drizzle tables exported from `src/schema/index.ts`: SQLite tables on D1 and a
SQLite file, as below, and PostgreSQL's own on PostgreSQL ([postgres](./postgres.md)). The worker imports that file as its schema, every procedure gets a typed client over it
as `context.db`, and migrations are generated from it.

```ts
// src/schema/index.ts
import { index, integer, sqliteTable, text } from "@slotform/db/orm";

export * from "@slotform/auth/schema";

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull(),
    name: text("name").notNull(),
    archived: integer("archived", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [index("projects_organization_idx").on(t.organizationId)],
);
```

With auth installed, the file also re-exports auth's tables (`export * from
"@slotform/auth/schema"`, plus its organization, passkey, oauth or devices subpath when those are on), so
they are migrated with the app's own; the auth pages say which.

## Rules

- Import every Drizzle piece (tables, columns, constraints, operators, `sql`, `alias`,
  `relations`, row types such as `InferSelectModel`) from `@slotform/db/orm`, never from
  `drizzle-orm`. A piece `/orm` lacks is a shortfall in Slotform, not a reason to import `drizzle-orm`.
- Keep every table in `src/schema/index.ts`: the worker, the migrations and the entity
  vocabulary all read that one file.
- Export one table per `export const`, and only tables, views and their relations: every value
  the file exports by name becomes an entity name.
- Give every table a primary key: the seed upserts by it.
- Declare a view with `sqliteView` from `/orm`, in one of three forms: `sqliteView("recent").as((qb)
  => qb.select().from(tasks).where(...))` (the columns are the select's),
  `sqliteView("recent", { id: text("id") }).as((qb) => qb.select()...)` or `.as(sql`select ...`)`
  (the columns you declare type its rows), and `sqliteView("recent", {...}).existing()` for one the
  database already holds. `slotform db generate` writes its `CREATE VIEW`. drizzle's own
  `sqliteView(name, columns).as(...)` takes `sql` only and fails a query builder at load with
  `query.inlineParams is not a function`; the `/orm` one accepts both.
- Declare search with `ftsTable`, never a raw virtual table: [full-text search](./fts.md).

## Export names are the entity vocabulary

Each value exported by name from `src/schema/index.ts` becomes an entity a procedure names in
`reads` and `writes`: `projects` above makes `reads: ["projects"]` type-check, and a misspelled
entity fails `pnpm check`. The vocabulary updates on `slotform generate` (and at `slotform dev`'s
start), not on a schema save. `export *` adds no names; auth contributes its own tables' names
itself, so `reads: ["member"]` works with no export here. Name an export for the entity it holds,
since the name is what the client's cache invalidation matches.

## Querying

Query through `context.db` in a procedure. Operators come from the same module:

```ts
import { and, desc, eq } from "@slotform/db/orm";
import { projects } from "../../schema/index.ts";

const rows = await context.db
  .select()
  .from(projects)
  .where(and(eq(projects.organizationId, input.organizationId), eq(projects.archived, false)))
  .orderBy(desc(projects.createdAt));
```

`alias(table, "name")` gives a second reference to a table for a self-join or a correlated
subquery; its name must differ from the table's own, or the subquery silently correlates to
itself. A fragment built with `sql` is typed `SQL`.

**Check:** `slotform generate`, then `pnpm check` passes.
