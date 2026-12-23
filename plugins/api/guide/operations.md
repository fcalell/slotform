# Operations

A query or a mutation is defined once in `src/worker/routes` with `query(config)` or
`mutation(config)`, and every adapter derives from it: the typed client (`api`), forms, the CLI
(`slotform api call`), MCP and direct calls in server code. The contract types live in
`@slotform/api/operation`. Route files live flat in `src/worker/routes/` (a subdirectory is
ignored); each named export is an object of operations, and the generated barrel merges every
file's exports into the router.

```ts
// src/worker/routes/projects.ts
import { mutation, query } from "virtual:slotform-operations";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";
import { organization } from "@slotform/auth/scope";

export const projects = {
  list: query({ auth: true, scope: organization, paginated: true, reads: ["projects"], expose: { client: true } })
    .input(z.object({ status: z.enum(["active", "archived"]).optional() }))
    .output(projectSchema)
    .run(async ({ input, context }) => {
      // context.db, context.user, context.session, context.organization, context.member
      // context.env.APP_URL: typed as the generated `Env` on Cloudflare, the declared `env` vars on node
      // input.organizationId (the scope), input.cursor and input.limit (paginated)
    }),

  create: mutation({ auth: true, scope: organization, can: ["create", "project"], writes: ["projects"], expose: { client: true } })
    .input(z.object({ name: z.string().min(1) }))
    .run(async ({ input, context }) => {
      if (input.name === "admin") throw refuse("Reserved name", { issues: [{ path: ["name"], message: "Reserved" }] });
    }),

  change: mutation({
    auth: true,
    scope: organization,
    can: ["update", "billing"],
    expose: { client: true, mcp: true },
    summary: "Change the organization's plan",
    writes: ["plan"],
  })
    .input(z.object({ plan: z.enum(["team", "pro"]), price: z.number() }))
    .output(planSchema)
    .decision(z.object({ price: z.number() }))
    .run(({ input, decide }) => (input.price !== current() ? decide({ price: current() }) : apply(input))),
};
```

A query without `paginated` answers its whole result: its `.output()` is the array,
`z.array(projectSchema)`, where a paginated query's is the row (`projectSchema`):

```ts
export const projects = {
  all: query({ reads: ["projects"], expose: { client: true } })
    .output(z.array(projectSchema))
    .run(({ context }) => context.db.select().from(projectsTable)),
};
```

`reads`, `writes` and `records` name entities, and a name must be one the app declares: an export of
the Drizzle schema, a table of auth, or a name added in `api({ entities: ["plan"] })`
([config](./config.md)). An operation naming any other entity fails the typecheck, so an app's first
operation with `reads: ["projects"]` needs the `projects` table or the entity declared first.

## Rules

- A route file exports operations and nothing else: every `export` of every file (`export *` in
  the generated barrel) is a key of the router, which `AppRouter`, the client and
  `.slotform/schema.ts` take whole. So `export const` is an object of operations (nested objects
  of operations are namespaces); a constant, a zod schema, a type's value or a helper function
  exported from a route file becomes a router key that is no operation. Keep those unexported
  in the file, or in `src/worker/lib/` and import them; `export type` and `export interface`
  are fine. These are the API's routes: the web app's `src/app/routes/` are
  TanStack file routes (`node_modules/@slotform/react/guide/routes.md`).
- Import `query` and `mutation` from `virtual:slotform-operations`, `z` from
  `@slotform/api/schema`, and `refuse` and the contract types from `@slotform/api/operation`,
  never the package root, which drags Node-only codegen into the worker bundle.
- Never read the session's active organization: a scope's id arrives in the input.
- Prefer `can: [action, resource]` to `rbac: [resource, actions[]]`; both check the same thing,
  and both run when both are set. `rbac` takes at least one action (`["task", []]` does not
  type-check), and an empty request is refused.
- A handler that applies nothing throws `refuse(message, { reason, issues })`. Any other throw
  answers `failed`, or `unknown` for a mutation that had started, and is logged, never shown.

## Options

| Option | Effect |
| --- | --- |
| none | Public, no middleware |
| `auth: true` | Requires a session |
| `scope` | Requires `auth: true`. A scope from `@slotform/auth/scope` (`organization`, or one declared with `defineScope`): the input gains `<name>Id`, and the row, every tier above it and the caller's `member` row of the organization are loaded into the context. A missing row, a non-member, and a row the consumer's membership or visibility predicates hide all refuse as `missing` |
| `can` / `rbac` | Require `auth: true` and a `scope`. Check the caller's role in the scope's organization against the roles the auth config declares. Names autocomplete from `auth({ organization: { ac } })`; with no organization they cannot be set |
| `expose` | `{ client: true }`, `{ mcp: true }` or both; none is internal |
| `summary` | A sentence describing the operation; required with `expose: { mcp: true }`, where it is the tool description |
| `rateLimit` | `"ip"`, `"email"` (keyed by `input.email`) or both |
| `paginated: true` | A query. Adds `cursor` and `limit` to the input; `limit` defaults to 20 and a value outside 1 to `maxLimit` refuses as `invalid` |
| `paginated: "window"` | A query. Adds `offset` and `limit` instead of `cursor`; the handler answers `{ data, total, offset }` (`paginateWindow`, [utilities](./utilities.md)) |
| `maxLimit` | With `paginated`: the most rows one call may ask for, 100 unless named (at most 10000); the default `limit` is 20 or `maxLimit` if lower |
| `sort` | A query with `paginated`: the columns a caller may order by (`sort: ["createdAt", "title"]`); the input gains `sort?: { column, direction }`, typed to them, and a `Table` over the read sends its header sort there |
| `reads` | A query: the entities it reads, autocompleting from the Drizzle schema's exports, auth's tables and the names `api`'s `entities` option adds |
| `writes` | A mutation: the entities it writes, from the same names |
| `records` | The entities of `reads` or `writes` the call names one record of, each by the input field holding its id (`records: { project: "id" }`): a change then refreshes that record's reads and the entity's whole reads, not its other records'. A name outside `reads`/`writes` or a field outside the input is a generation diagnostic |
| `revisionField` | A mutation's required string input field carrying the revision of its one `records` target the caller read (`revisionField: "version"`). The handler writes only at that revision and answers `committed(result, revision)` ([versioned records](#versioned-records)) |
| `repeatable: true` | A mutation safe to submit again unchanged. Nothing else is retried |
| `selects` | A query: the dotted name of the mutation, of the same scope, whose selection it reviews. Its input is the filter, its handler answers the members that mutation may act on, and the caller reads `{ count, snapshot }` ([a selection over a query](./utilities.md#selection-over-a-query)) |
| `lifetime` | A query: `"observed"` keeps its answer only while a view observes it, never preloaded or drawn stale; `"retained"` (the default) keeps it cached |
| `stream` | `true`, or `"resumable"` for a handler that can continue a run ([streams](#streams)). A query whose handler is an `async function*`: it yields chunks, each validated against `.output()` (the chunk's schema) and projected as a result is, and reads `signal`, which aborts when the caller stops. Exposed to the client alone ([streams](#streams)) |

The generated schema carries `reads`, `writes`, `records`, `selects`, `lifetime`, `stream` and `resumable`; a mutation that may have applied
refreshes every query whose `reads` meet its `writes` ([client](./client.md)), and an operation
that declares nothing refreshes nothing. A query with `writes` or `repeatable`, and a mutation
with `paginated`, `sort`, `reads`, `lifetime`, `selects` or `stream`, is a type error
and a generation diagnostic naming the operation; so is `.decision()` on a query, and a stream
that pages, declares `lifetime` or is exposed to MCP.

A scoped or paginated operation takes an object input schema, which keeps its unknown-key policy
(`.strict()` refuses extras) and refinements, or a `z.discriminatedUnion(key, [...])` of
objects, each member gaining the keys the config adds and the client's input leaving the scope
key out of every member. Another schema, or one declaring a key the config adds, throws when the
route loads. A union's refinements on the union itself are dropped; put them on its members. A
`Form` draws such a union as one form
(`node_modules/@slotform/react-ui/guide/forms.md#a-union-input`).

## Kind, exposure and results

- **Kind.** `query(...)` only for a proven read: it travels as a `GET`, and MCP marks it
  read-only. Anything that changes state, starts work, issues a credential or records evidence is
  a `mutation(...)`.
- **Exposure.** `expose: { client: true }` serves it to the client and the CLI,
  `{ mcp: true }` (with `summary`) to MCP. None is internal: only direct calls reach it, and its
  name is in no client metadata.
- **Results.** An exposed query declares `.output()`, a selection read aside, whose answer follows from
  `selects`. A paged query declares its row; the
  envelope follows from `paginated`. One schema types two sides: the caller sends `z.input` and
  the handler reads `z.output` of `.input()`, and the handler returns the input of `.output()`
  while the caller receives its output (a `.default()` field is optional for the caller and
  present in the handler). A mutation without `.output()` answers `null` on every adapter and to
  a direct call, and its result type says so. `.decision(schema)` declares a next step that
  `decide(value)` returns instead of applying.
- **Middleware.** `.use()` returns extra context, typed from its return value. A reusable one is
  typed `Middleware<TContextIn, TExtra>` (`import type` from `@slotform/api`):

```ts
query({ auth: true })
  .use(async ({ context }) => {
    const project = await findProject(context.db, context.session);
    if (!project) throw refuse("No such project", { reason: "missing" });
    return { project };
  })
  .run(({ context }) => context.project);
```

How the screen tells a missing subject from another failure is under [missing](./client.md#missing).

## Policy

`src/worker/policy.ts` default-exports `definePolicy({ discover, authorize, project })`. The
executor applies it on every adapter and on direct calls: `discover` hides an operation from a
caller (calling it by name refuses as unknown), `authorize` refuses a validated call, and
`project` narrows a result before its schema validates it. For a mutation, `authorize` may instead
return `decide(value)`: the call answers `decision` with that value and applies nothing, for a next
step the policy owns (an approval to ask for). The policy declares its schema as `decision`, and every
mutation's description (MCP's output schema among them) carries it beside the operation's own.

## Operations defined at run time

An app whose operations change while it runs, such as the verbs an installed extension adds,
default-exports `defineProvided({ operations })` from `src/worker/provided.ts`: `operations()`
answers those defined now by dotted name, each made with `query(...)` or `mutation(...)` as a
route's is. They run through the same pipeline, policy included, on MCP and direct calls
(`worker.callByName`). A name the routes hold stays the routes'; one exposed to the client, whose
wire is generated, or with a declaration problem is not served, and the worker logs it once.

```ts
export default defineProvided({
  operations: () => extensionOperations(),
});
```

## Order of a call

Exposure, the caller's identity, discovery, the submission's revision, input validation, scope
and role, `authorize`, the handler, `project`, result validation.

## The caller's credential

The worker reads the credential once per listener and request into `context.credential`:
`{ kind, listener }`, where `kind` is `browser` (a session cookie, also a native app's),
`device` (a device key as `Authorization: Bearer`), `delegated` (an MCP grant, which carries the
identity it verified), `public` (nothing presented) or `development` (nothing presented while the
runtime runs in development). `auth: true` reads the session from that credential alone, past the
cookie cache: `public`, `development` and a context with no credential (a job's, a direct call's
own) are `unauthenticated`. Narrow an operation to one kind with `.use()`:
`context.credential?.kind !== "browser"` throws `refuse(..., { reason: "forbidden" })`.

## Outcomes

Every adapter answers one outcome: `done` with the result, `decision` (nothing applied),
`refused` with a reason (`unauthenticated`, `unknown`, `missing`, `forbidden`, `invalid` with
field issues, `stale`, `conflict`, `limited`, `refused`), `failed` (nothing applied), `applied` (the
mutation committed but its result cannot be disclosed) and `unknown` (a mutation may have
applied: its handler threw anything but a refusal, or its reply was lost, which the client answers itself). A handler refuses with `throw refuse(message, { reason, issues })`. A client call
resolves `done` and throws an `OutcomeError` carrying the rest; `outcomeOf(error)` reads it.

## Streams

```ts
answer: query({ auth: true, expose: { client: true }, stream: true })
  .input(z.object({ question: z.string() }))
  .output(z.string())
  .run(async function* ({ input, context, signal }) {
    for await (const word of context.model.answer(input.question, { signal })) yield word;
  }),
```

A stream runs every check a query does before its handler starts (caller, discovery, input,
scope, role, `authorize`) and answers a refusal or failure there as an ordinary outcome: the
client call throws it before any chunk. Each chunk is projected by the policy and validated
against `.output()`; a chunk that fails either, a `refuse(...)` the handler throws or any other
throw ends the stream with that outcome, which the client's iterator throws after the chunks
already sent. A policy whose `project` refuses mid-stream (the caller lost the subject) ends it
the same way. Stopping (the client's signal, `return()`, or the last observer leaving) aborts
the handler's `signal`. A stream is client-only: MCP answers a call whole, so exposing one to it
is a generation diagnostic. A direct `worker.call` and `slotform api call` collect the chunks, in
order, into one `done` result.

The chunks of one opening are a run: the executor names it and numbers its chunks from 1, so neither is
in the handler's result. The client gives each chunk once, in order, as `{ run, at, chunk }`. Where one
is missing, or the connection ends before the stream did, its iterator throws a `StreamBrokenError`
(`cut` or `gap`) with the `position` last read. A call with that position in `context.resume` continues
the run when the operation is declared `stream: "resumable"`, whose handler also reads `run` and
`after` (0 for a new run) and yields only the chunks past `after`, in the order it first gave them:

```ts
log: query({ auth: true, expose: { client: true }, stream: "resumable" })
  .input(z.object({ job: z.string() }))
  .output(z.string())
  .run(async function* ({ input, context, after, signal }) {
    const log = context.logs.read(input.job, context.user.id);
    if (after > 0 && !log.holds(after)) throw unresumable();
    yield* log.from(after, signal);
  }),
```

`run` and `after` come from the caller: they say where to continue, never what the caller may read. A
resume runs every check again. Any other stream, and a handler that throws `unresumable()` (from
`@slotform/api/operation`), answers a resume as `unresumable`: drop the chunks held and open the
stream again.

## Revisions

Each exposed operation has a revision over all a call depends on: its kind, scope, input, result
and decision (the policy's too), paging, and what it writes. A mutation from the client carries the
revision it was built against and is refused as `stale` when it differs, before anything runs; a
query of an old client is refused the same way. An MCP tool lists its revision in
`_meta["slotform/revision"]`, and a call that carries it back is held to it.

A call runs at the revision it entered at: an operation defined at run time that changes while the
call is being admitted refuses it as `stale`. A policy that stores a call to run later (an approval)
keeps `operation.revision` beside its input, and passes it to
`worker.callByName(name, input, { context, submission, revision })`.

Everything exposed has one JSON form, which the client schema, MCP and the CLI read: a `z.date()` is
a `date-time` string, and one sent as that string is read as a `Date` on every adapter. A `bigint`,
a `Map`, a result that ends in a `.transform()` or any other part with no JSON Schema form fails
generation, naming the operation and the path: end a transform with `.pipe(schema)`. A `.refine()`
has no JSON form either; the server still runs it.

## Versioned records

A record two people may edit keeps a revision, any opaque string that changes with every write. The
read answers it, the mutation takes it back in its `revisionField`, and the handler writes only
while the record still has it, in one statement that returns the revision it produced:

```ts
rename: mutation({
  auth: true,
  scope: organization,
  writes: ["projects"],
  records: { projects: "id" },
  revisionField: "version",
  expose: { client: true },
})
  .input(z.object({ id: z.string(), version: z.string(), name: z.string().min(1) }))
  .run(async ({ input, context, committed }) => {
    const [row] = await context.db
      .update(projects)
      .set({ name: input.name, version: crypto.randomUUID() })
      .where(
        and(
          eq(projects.id, input.id),
          eq(projects.organizationId, input.organizationId),
          eq(projects.version, input.version),
        ),
      )
      .returning({ version: projects.version });
    if (!row) {
      throw refuse("This changed since you read it. Review it again.", { reason: "conflict" });
    }
    return committed(null, row.version);
  }),
```

A versioned mutation returns `committed(result, revision)` or its declared decision; a bare result is
a type error. The `done` outcome carries that revision, whoever wrote after it, and the client sends a
later write made from the same answer at it. Never read the revision back after the write: another
writer may have moved it. For a record that may not exist yet, the read answers a version of its own
for the absent row, and a write at that version is an `insert ... on conflict do nothing`, never an
upsert.

## Direct calls and the CLI

`worker.call(operation, input, { context })` runs the same pipeline without a request; a
stream's chunks come back as one array.
`options` also takes the `submission` the call belongs to and the `revision` it was made against.
`slotform api call --url <rpc> [--operation <name> --input <json>] [--token <t>]` lists what the
caller may discover or calls one operation (a stream's chunks printed as one array); its exit status is the outcome (done 0, failed 1,
refused 2, decision 3, applied 4, unknown 5).

## Add an operation

1. Name what it reads or writes (the Drizzle tables by their export names), who may call it
   (public, signed in, a member of a scope, a member who `can` act), whether it pages and how it
   is exposed. **Check:** you can write its `query({ ... })` or `mutation({ ... })` line.
2. Add it to a file in `src/worker/routes/`, a new named export or a key of an existing one. A new
   file joins the router when `slotform generate` (or `slotform dev`'s watcher) rewrites the
   barrel. **Check:** `slotform generate`, then `pnpm check` passes.
3. Call it through the typed client ([client](./client.md)); the cache invalidates from its
   `writes` on its own, as in `useMutation(api.projects.rename.mutation())`. **Check:**
   `pnpm check` passes, and the call answers under `pnpm dev`.
