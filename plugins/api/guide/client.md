# Calling the API

`createApi` from `@slotform/query/tanstack-query` binds the app's operations as `api`, on the web
and the phone alike, from the generated worker's `AppRouter`, imported type-only, so the app holds
none of the worker's source.

```ts
// src/app/lib/api.ts, written by `slotform init` when query() is configured
import { createApi } from "@slotform/query/tanstack-query";
import type { AppRouter } from "../../../.slotform/worker";

export const api = createApi<AppRouter>(); // url "/rpc", credentials "include"
```

Each exposed query is `api.x.y.query(input)`, a `Query`, and each exposed mutation is
`api.x.y.mutation()`, a `Mutation`. A query travels as `GET` (its input in the URL) and a mutation
as `POST`. Nothing else is reachable: no query key, no cache, no transport call.

On the phone, pass an absolute `url` (`process.env.EXPO_PUBLIC_API_URL`). `headers` takes an
object, or a function returning one or a promise of one, read on every request (a key the device's
secure store answers later). `url` takes a function too, for a server chosen while the app runs (a
phone told its server's address at sign-in). A machine with no browser sends its device key there:
`headers: { authorization: "Bearer " + key }` (see the auth plugin's devices page).

## Queries and mutations

```tsx
const projects = api.projects.list.query({ stage });
const { data, status, error, refreshing } = useQuery(projects);
const create = useMutation(api.projects.create.mutation());
await create({ name });
```

- `useQuery(query)` is the query's whole state: `data` (only a real answer, never a stand-in),
  `status` (`idle` before its input exists, `waiting`, `ready`, `failed`, `missing`), `error` (a
  failed refresh keeps `ready` and its data beside the error) and `refreshing`. Pass `skipToken`
  as the input to leave a query idle until its input exists.
- Paging is the operation's declaration, not the call's: a `paginated: true` query's
  `query(input)` pages by cursor and a `paginated: "window"` one by window, each a `Query` of its
  rows that a collection pages (`node_modules/@slotform/query/guide/pages-and-streams.md`). The
  input drops `cursor` or `offset`.
- A `stream: true` query's `query(input, { onDone })` is a `StreamRead` of its chunks so far,
  opened when a view observes it: it draws as writing until the stream ends, `stop()` ends it and
  resolves with the chunks so far, and `onDone` gets every chunk when it ends on its own. Fold the
  chunks with `.select()` (`answer.select((words) => words.join(""))`) and hand that to a
  `Thread`'s `reply`; see `node_modules/@slotform/query/guide/pages-and-streams.md#streams`.
- `useMutation(mutation)` is its send: it resolves with the result once the reads it changed stand
  refreshed, or rejects with the outcome. Sends that write the same entity in the same scope reach
  the server one after another in the order they were made, each once the one before settled. A `Form` takes the mutation itself,
  `act={api.x.create.mutation()}`.
- `useRefresh()` asks a query again, for an explicit Refresh act.
- Drawing a query on a screen is `node_modules/@slotform/query/guide/reads.md`.

## Scope

An operation with a `scope` takes the scope's id in its input (`organizationId`, `projectId`), and
the route's boundary supplies it: `ScopeBoundary` from `@slotform/ui-core/react/scope` hands the
ids the layout resolved from the URL slug to the tree under it, and a screen under it makes its calls
on `const scopedApi = useScoped(api)` from `@slotform/query/tanstack-query`. Every query and send
made there whose operation names that key gets the id (an explicit id wins). The query's identity
carries the id, so two organizations' `projects.list` never share an answer, sibling boundaries
never share a scope, and a send carries the scope it was made under even when the screen moved to
another before it was submitted.

A boundary under another extends the outer ids (a project's `{ projectId }` joins the
organization's `{ organizationId }`). A call that names another scope passes its id.

A route `loader` runs before the boundary renders, so it names the ids it resolved, in the input or
once with `scoped(api, { organizationId })`. A query or a send of a scoped operation made on the
bare `api` with no id throws before any request, naming the operation and the key.

## Not found

An operation that refuses as `missing` reaches the screen as `status: "missing"`, which a frame
draws as its not-found state; `isMissing(error)` from `@slotform/api/client` tells it apart in code
of your own.

## Refreshing what changed

Write no invalidation code. An operation declares what it reads and writes (`reads`, `writes` on
`query(...)` and `mutation(...)`), the generated schema carries both, and the client refreshes from
them alone:

- A mutation that committed, or may have (a lost response, `applied`, `unknown`), refreshes every
  cached query whose `reads` meet its `writes`, so a list gains a record its filter now matches.
  Where both name one record of a resource (`records`), only the same record meets: renaming
  project A refreshes A's `projects.get` and every list of projects, never B's. A query asked in another id of the mutation's own scope
  (another organization) is left alone. A refusal, a failure before the handler and a decision
  refresh nothing.
- The send resolves once the active queries it met have refetched. A query nobody observes is
  marked stale and refetches when it is next drawn; one marked while offline refetches on
  reconnect.
- The client only refetches: it never writes a mutation's result into a query's answer, so a
  summary never takes detail the caller's query did not ask for.
- A change the API never answered (a socket frame) calls
  `invalidateForWrites(queryClient, ["member"], scope, { member: id })` from
  `@slotform/api/query-invalidation`, the records left out when it changed the resource as a whole.
  A query already fetching keeps that fetch and refetches once after it, so a burst of changes
  never starves a read nor holds open a send whose refresh met it.
- The names are the app's `Entity` (the union in `.slotform/operations.ts`, also exported from
  `.slotform/worker`), so a typo fails `tsc` on web and phone.

## Submissions

Each send of a mutation carries a submission id (`x-slotform-submission`), which the handler reads
as `submission`. A send repeated with the same input after an outcome that may have applied (a
lost response, `unknown`) carries the same id, so the server can recognise one logical submission
tried twice; any other outcome, or another input, starts a new one.

## Lifetime

A query declared `lifetime: "observed"` serves only the views that observe it: it is never
preloaded, is dropped when its last observer leaves, and its answer is cleared when a refresh fails
or the connection drops, so it never stands in as a stale copy. The default, `retained`, keeps the
answer cached and draws it beside a failed refresh.

`lifetime: { maxAge: 60_000 }` is `observed` with a bound on age: an answer older than `maxAge`
milliseconds since its fetch is cleared whether or not a refresh answered, and asked again while a
view observes it, so it waits rather than drawing an expired answer. The age is declared on the
query, not carried with each answer: an answer whose end is in its own data (a code's `expiresAt`)
is the view's to draw and the server's to refuse.

**Check:** `pnpm check` passes, and the screen shows the data under `pnpm dev`.
