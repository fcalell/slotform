# Pagination and slugs

Helpers an operation handler imports: cursor and window pagination over a Drizzle query, a
selection resolved to a where clause, and slugs for a URL segment.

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
values once the others are spent, so no order value leaves the server. When that row no longer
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

A `paginated: "window"` query answers a page at an offset, the filter's total and its membership,
all from the one `where`:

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
// { data: Task[], total: number, membership: string, offset: number }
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
  // The ids, the count and the membership come from this query: join what `where` and the order name.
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
returns. The count and the ids are distinct ids, so a join that repeats a row counts and pages it
once. Each page reads every matching id to answer `total` and `membership`, a digest of those ids
in any order (`await membership(ids)` from `@slotform/api/lib/membership`, Web Crypto's SHA-256, which a handler that is not
SQL answers with too): it names the set without listing it, so a page answered with another
membership tells the client the list changed even at the same total. Keep the filter's columns
indexed: the read scans the matches.

`paginate` takes `sorts` too, columns only: a keyset reads the order values off the row, which an
expression is not. Order a cursor list by a column, or window it.

## Selection over a query

A `Table` with `choose` over a window read can hold "every row the query matches but these",
with the membership the read answered with. The mutation takes that as a field, `selector(query)`
from `@slotform/api/schema` (`{ ids } | { query, except, membership }`, the query typed as the
list's filter), resolves it with `chosen` and acts on the members it returns, never on the query
again:

```ts
import { chosen, eachMember, sqlMembers } from "@slotform/api/lib/chosen";
import { memberReport, selector } from "@slotform/api/schema";

const query = z.object({ q: z.string().optional() });
const where = ({ q }: z.infer<typeof query>) => (q ? like(tasks.title, `%${q}%`) : undefined);

archive: mutation({ auth: true, writes: ["tasks"], expose: { client: true } })
  .input(z.object({ tasks: selector(query) }))
  .output(memberReport)
  .run(async ({ input, context }) => {
    const source = sqlMembers({
      db: context.db,
      idColumn: tasks.id,
      where,
      permitted: eq(tasks.ownerId, context.session.user.id),
    });
    return eachMember(await chosen(input.tasks, source), (id) => archiveTask(id));
  }),
```

Build the list's `where` from the same `query` function and `permitted`, so the selection, the
membership and the table mean the same rows. `permitted` is the condition the list adds for the
caller, its scope and access rule; both forms resolve inside it when the mutation runs:

- `{ ids }` acts on the ids the caller still reaches; an id that left the caller's reach, or was
  named by hand, is untouched.
- `{ query, except, membership }` acts on every row the query matches but the excepted, only while
  those rows still have the reviewed membership. A row added, removed, swapped at the same count or
  moved in or out of the caller's reach since the review refuses the whole selection with
  `SELECTION_CHANGED` ("The selection changed since it was reviewed. Review it again.") and applies
  nothing, so a row the viewer never reviewed is never acted on and no hidden row reaches the
  browser.

`chosen` takes any `MemberSource` (`matching(query)` and `reached(ids)`, the rows the caller may
act on now); `sqlMembers` is the one over a table, through the same `join` a window takes. Each id
list binds one value, so a selection of any length fits a D1 statement.

`eachMember(chosen, act)` acts on each member in turn and returns a `MemberReport` (`memberReport`
from `/schema`): `act` resolves `true` once it applied and `false` when the member was gone by
then (untouched); a refusal leaves that member untouched and goes on; any other failure (a host that
stops answering) leaves that member `unknown`, stops, and leaves every member after it untouched.
Return the report: a chosen bar's `report` names the untouched and the unknown members and offers no
Retry, so the selection is never sent again whole. An act that applies to every member at once (one
`delete ... returning`) proves its one result instead: the ids it returned applied, the rest
untouched.

The client passes the table's `picked` whole: `mutateAsync({ tasks: picked })`. A read that is
not SQL answers `{ count, membership }` (or a window's `membership`) from the same ids it resolves
the selection against, as the showcase's deploys do.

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
