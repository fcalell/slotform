# Procedures

A procedure is one typed endpoint. Route files live flat in `src/worker/routes/` (a
subdirectory is ignored); each named export is an object of procedures, and the generated
barrel merges every file's exports into the router.

```ts
// src/worker/routes/projects.ts
import { procedure } from "virtual:slotform-procedure";
import { ApiError } from "@slotform/api/error";
import { z } from "@slotform/api/schema";
import { organization } from "@slotform/auth/scope";

export const projects = {
  list: procedure({ auth: true, scope: organization, paginated: true, reads: ["projects"] })
    .input(z.object({ status: z.enum(["active", "archived"]).optional() }))
    .query(async ({ input, context }) => {
      // context.db, context.user, context.session, context.organization, context.member
      // context.env.APP_URL: typed as the generated `Env` on Cloudflare, `unknown` on node
      // input.organizationId (the scope), input.cursor and input.limit (paginated)
    }),

  create: procedure({ auth: true, scope: organization, can: ["create", "project"], writes: ["projects"] })
    .input(z.object({ name: z.string().min(1) }))
    .mutation(async ({ input, context }) => {
      if (input.name === "admin") throw new ApiError("BAD_REQUEST", { message: "Reserved name" });
    }),
};
```

## Rules

- A route file exports procedures and nothing else: every `export` of every file (`export *` in
  the generated barrel) is a key of the router, which `AppRouter`, the client and
  `.slotform/schema.ts` take whole. So `export const` is an object of procedures (nested objects
  of procedures are namespaces); a constant, a zod schema, a type's value or a helper function
  exported from a route file becomes a router key that is no procedure. Keep those unexported
  in the file, or in `src/worker/lib/` and import them; `export type` and `export interface`
  are fine. These are the API's routes: the web app's `src/app/routes/` are
  TanStack file routes (`node_modules/@slotform/react/guide/routes.md`).
- Import `procedure` from `virtual:slotform-procedure`, `z` from `@slotform/api/schema`, and
  `ApiError` from `@slotform/api/error`, never the package root, which drags Node-only
  codegen into the worker bundle.
- A procedure with a `scope` or `paginated` takes an object input schema, which keeps its
  unknown-key policy (`.strict()` refuses extras) and refinements, or a
  `z.discriminatedUnion(key, [...])` of objects, each member gaining the keys the config adds and
  the client's input leaving the scope key out of every member. Another schema, or one declaring a
  key the config adds, throws when the route loads. A union's refinements on the union itself are
  dropped; put them on its members. A `Form` draws such a union as one form
  (`node_modules/@slotform/react-ui/guide/forms.md#a-union-input`).
- Use `.query()` for a read and `.mutation()` for a write: a query travels as a `GET`, and MCP
  marks it read-only. `.handler()` is a mutation.
- Declare `reads` on every query and `writes` on every mutation that touches an entity. The client
  invalidates caches from them, and a procedure that declares nothing invalidates nothing.
- Prefer `can: [action, resource]` to `rbac: [resource, actions[]]`; both check the same thing,
  and both run when both are set. `rbac` takes at least one action (`["task", []]` does not
  type-check), and an empty request is refused.
- Never read the session's active organization: a scope's id arrives in the input.

## Options

| Option | Effect |
| --- | --- |
| none | Public, no middleware |
| `auth: true` | Requires a session |
| `scope` | Requires `auth: true`. A scope from `@slotform/auth/scope` (`organization`, or one declared with `defineScope`): the input gains `<name>Id`, and the row, every tier above it and the caller's `member` row of the organization are loaded into the context. A missing row, a non-member, and a row the consumer's membership or visibility predicates hide all answer `NOT_FOUND` |
| `can` / `rbac` | Require `auth: true` and a `scope`. Check the caller's role in the scope's organization against the roles the auth config declares. Names autocomplete from `auth({ organization: { ac } })`; with no organization they cannot be set |
| `rateLimit` | `"ip"`, `"email"` (keyed by `input.email`) or both |
| `paginated: true` | Adds `cursor` and `limit` to the input; `limit` defaults to 20 and a value outside 1 to `maxLimit` answers `BAD_REQUEST` |
| `paginated: "window"` | Adds `offset` and `limit` instead of `cursor`; the handler answers `{ data, total, offset }` (`paginateWindow`, [utilities](./utilities.md)) |
| `maxLimit` | With `paginated`: the most rows one call may ask for, 100 unless named (at most 10000); the default `limit` is 20 or `maxLimit` if lower |
| `sort` | With `paginated` (without it the procedure throws when built): the columns a caller may order by (`sort: ["createdAt", "title"]`); the input gains `sort?: { column, direction }`, typed to them, and a `Table` over the read sends its header sort there |
| `reads` / `writes` | The entities a query reads or a mutation writes, autocompleting from the Drizzle schema's exports, auth's tables and the names `api`'s `entities` option adds. The generated schema carries them, and a mutation that may have applied refreshes every query whose `reads` meet its `writes` ([calling the API](./client.md)) |
| `lifetime` | A query's: `"observed"` keeps its answer only while a view observes it, never preloaded or drawn stale; `"retained"` (the default) keeps it cached |

## Input and output

One schema types two sides: the caller sends `z.input` and the handler reads `z.output`. A
`.default()` field is optional for the caller and present in the handler; a `.transform()` field
takes the value before the transform and hands over the value after it. `.output(schema)`
mirrors it: the handler returns the schema's input, and the caller receives its output.

## Middleware on one procedure

`.use()` returns extra context, typed from its return value. Type a reusable one with
`Middleware<TContextIn, TExtra>` from `@slotform/api`:

```ts
procedure({ auth: true })
  .use(async ({ context }) => {
    const project = await findProject(context.db, context.session);
    if (!project) throw new ApiError("NOT_FOUND");
    return { project };
  })
  .query(({ context }) => context.project);
```

How the screen tells it from another failure is under [not found](./client.md#not-found).

**Check:** `pnpm check` passes.
