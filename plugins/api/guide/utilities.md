# Pagination and slugs

Helpers an operation handler imports: cursor and window pagination over a Drizzle query, the members
of a selection, and slugs for a URL segment. They write the SQL of the dialect their column belongs
to, SQLite (D1 included) or PostgreSQL 16 and later.

## Cursor pagination

A `paginated: true` query ([operations](./operations.md)) takes `input.cursor` and
`input.limit`; hand both to `paginate` with a relational query whose rows have `id` and
`createdAt` (or the order columns you name):

```ts
import { paginate } from "@slotform/api/lib/cursor";

return paginate(db.query.projects, {
  where: eq(projects.organizationId, input.organizationId),
  orderBy: { column: projects.createdAt, direction: "desc" },
  idColumn: projects.id,
  cursor: input.cursor,
  limit: input.limit,
});
// { data: Project[], nextCursor: string | null }
```

Rows order by the order column in the direction given, an empty value (`null`) last either way,
then by `id` in the first column's direction, so a `desc` page is the newest rows and rows sharing
a moment page in a stable order by `id`. The cursor carries only the last row's `id`: the next page
reads that row again under the same `where` and continues past its order values, into the empty
values once the others are spent, so no order value leaves the server. The values are compared as the
database stores them, so a `bigint` past JavaScript's integers and a timestamp's microseconds keep
their place. When that row no longer
matches (deleted, moved out of the filter, no longer permitted) the next page refuses as `stale`,
and the client reads the list again from its first page.
`nextCursor` is `null` on the last page.

`orderBy` takes one column or an array of them (`[{ column: tasks.title, direction: "asc" }, ...]`),
and `sort: input.sort` (the caller's, from an operation declaring `sort`) replaces it; `id` is always
the last tiebreak. Any column of the table is a key, nullable or not.

`columns` is Drizzle's relational `columns` config narrowed to exclusion: the row's keys other than
`id`, each `false` (`columns: { body: false }`), order columns included. The answer's row type omits
each key it names, and `id` always stays because the cursor is it. A malformed cursor (not base64,
not the JSON of one id, an empty id) refuses as `invalid`, before any query. `clampLimit(limit)` keeps a limit within 1 to
`LIMIT_CEILING` (10 000), defaulting to `DEFAULT_LIMIT` (20).

## Window pagination

A `paginated: "window"` query answers a page at an offset and the filter's total, both from the one
`where`:

```ts
import { paginateWindow } from "@slotform/api/lib/window";

return paginateWindow(db.query.tasks, {
  where: input.q ? like(tasks.title, `%${input.q}%`) : undefined,
  orderBy: { column: tasks.createdAt, direction: "desc" },
  idColumn: tasks.id,
  sort: input.sort,
  offset: input.offset,
  limit: input.limit,
  db,
});
// { data: Task[], total: number, offset: number }
```

Order follows the same rules as `paginate`, and a window may order by an SQL expression, not only a
column. `sorts` maps each key the query's `sort` names to what it orders by, a column or an
expression, so the header sort of a `Table` reaches the whole query:

```ts
import { bm25, eq, sql } from "@slotform/db/orm";

const nocase = (column: SQLiteColumn) => sql`${column} collate nocase`;

return paginateWindow(db.query.tasks, {
  where: match ? sql`${taskSearch} MATCH ${match}` : undefined,
  // A search with no sort ranks by relevance.
  orderBy: match
    ? { column: bm25(taskSearch), direction: "asc" }
    : { column: tasks.addedAt, direction: "desc" },
  sorts: { title: nocase(tasks.title), points: tasks.points },
  sort: input.sort,
  // The ids and the count come from this query: join what `where` and the order name.
  join: (query) => query.innerJoin(taskSearch, eq(taskSearch.rowid, tasks.seq)),
  idColumn: tasks.id,
  offset: input.offset,
  limit: input.limit,
  db,
});
```

A key `sorts` does not name sorts by the column of that name (and an unknown key answers
`invalid`). The page is read ids first: one statement orders and pages the ids alone (a sorter
holding a key and an id, not every column of a wide row), then the rows are read by id among the ids the filter still matches, so a deep offset over tens of
thousands of rows stays a narrow sort and a row that left the filter between the two reads never
returns. A join that repeats a row counts it once and pages it once, at its first place in the order.
Keep the filter's columns indexed: the total scans the matches.

`paginate` takes `sorts` too, columns only: a keyset reads the order values off the row, which an
expression is not. Order a cursor list by a column, or window it.

## Selection over a query

A person who ticks "all" reviews the rows one named mutation may act on, not the rows loaded. Two
operations make that: the mutation, which takes its rows as `selector(filter)`, and a selection read
that names it in `selects` and answers its members.

```ts
import { eachMember, sqlMembers } from "@slotform/api/lib/chosen";
import { memberReport, versionedSelector } from "@slotform/api/schema";
import { tasks as table } from "../../schema/index.ts";

const filter = z.object({ q: z.string().optional() });

const members = (db: Db, userId: string) =>
  sqlMembers({
    db,
    idColumn: table.id,
    revision: table.version,
    permitted: eq(table.ownerId, userId),
    where: ({ q }: z.infer<typeof filter>) => (q ? like(table.title, `%${q}%`) : undefined),
  });

export const tasks = {
  archivable: query({ auth: true, reads: ["tasks"], selects: "tasks.archive", expose: { client: true } })
    .input(filter)
    .run(({ input, context }) => members(context.db, context.user.id).matching(input)),

  archive: mutation({ auth: true, writes: ["tasks"], expose: { client: true } })
    .input(z.object({ tasks: versionedSelector(filter) }))
    .output(memberReport)
    .run(async ({ input, context, chosen }) => {
      const source = members(context.db, context.user.id);
      const picked = await chosen(input.tasks, source);
      const gone = await context.db
        .delete(table)
        .where(source.unchanged(picked))
        .returning({ id: table.id });
      if (gone.length !== picked.members.length) {
        throw refuse("The selection changed since it was reviewed. Review it again.", { reason: "conflict" });
      }
      return { applied: gone.map(({ id }) => id), untouched: [], unknown: [] };
    }),
};
```

The selection read answers `{ count, snapshot }`: how many rows the mutation may act on, which the
page shows less the rows unticked, and evidence of the set reviewed. The client asks for it only when
everything is ticked, and sends one of:

- `{ ids }`, the rows ticked by hand. Over a versioned record (`versionedSelector`, and a source with
  `revision`) it is `{ ids, revisions }`, the revision of each id as the list answered it.
- `{ query, except, snapshot }`, every row the filter matches but the excepted.

The handler's `chosen(selection, source)` reads the members again and refuses as `conflict`, before any
write, a selection that is not the one reviewed: a row added, removed, edited or swapped at the same
count, an id out of reach, another caller, scope, filter, operation or contract, or a review older
than fifteen minutes. A snapshot grants nothing: `permitted` and the operation's own checks decide
who may act. Build the list's `where` from the same `filter` function and `permitted`, so the list, the
count and the write mean the same rows.

`source.unchanged(picked)` is the condition of one write over every member: in that same statement each
reviewed row is still there at its revision and the filter matches no other, so it touches all of them
or none. On PostgreSQL choose and write in one transaction, `db.transaction((tx) => ...)` with the
source over `tx`: the members stay locked until it commits, and `sqlMembers` throws outside one.

An act on each member in turn (a host to call, a file to move) is `eachMember(picked, act)`. `act` takes
the member and writes only while it is still permitted and at `member.revision`, resolving `true` once
it applied and `false` when the row had changed or gone (untouched). A refusal leaves that member
untouched and goes on; any other failure leaves it `unknown`, stops, and leaves every member after it
untouched. Return the `MemberReport`: a chosen bar's `report` names the untouched and the unknown
members and offers no Retry, so the selection is never sent again whole. On PostgreSQL choose in a short
transaction and act after it.

Rows that are not in a table answer through a `MemberSource` of their own, `matching(query)` and
`reached(ids)`, each member `{ id, revision }` with `revision: null` where the record keeps none, as
the showcase's deploys do.

## Slugs

```ts
import { isReservedSlug, slugify } from "@slotform/api/lib/slugify";

slugify("My Project");       // "my-project"
slugify("shop.example.com"); // "shop-example-com": a dot is a word boundary
isReservedSlug("admin");     // true
```

`slugify` never refuses. An operation checks `isReservedSlug(slug)` and refuses a reserved slug as
its own field error; the words are `RESERVED_SLUGS`. An organization's slug is refused on the server
by auth (`node_modules/@slotform/auth/guide/organizations.md`).

**Check:** `pnpm check` passes, and a list call pages past the first `nextCursor`.
