# Operations

A query or a mutation is defined once in `src/worker/routes` with `procedure(...)`, and every
adapter derives from it: the typed client (`api`), forms, the CLI (`slotform api call`), MCP and
direct calls in server code. The contract types live in `@slotform/api/operation`.

```ts
change: procedure({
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
  .mutation(({ input, decide }) => (input.price !== current() ? decide({ price: current() }) : apply(input))),
```

- **Kind.** End with `.query()` only for a proven read; anything that changes state, starts
  work, issues a credential or records evidence ends with `.mutation()`. A query with `writes`
  or `repeatable`, and a mutation with `paginated`, `sort` or `reads`, is a type error and a
  generation diagnostic naming the operation.
- **Exposure.** `expose: { client: true }` serves it to the client and the CLI,
  `{ mcp: true }` (with `summary`) to MCP. None is internal: only direct calls reach it, and its
  name is in no client metadata.
- **Results.** An exposed query declares `.output()`. A paged query declares its row; the
  envelope follows from `paginated`. A mutation without `.output()` answers `null` on
  every adapter and to a direct call, and its result type says so. `.decision(schema)` declares a next step `decide(value)` returns.
- **Repeatability.** `repeatable: true` marks a mutation safe to submit again unchanged. Nothing
  else is retried.

## Policy

`src/worker/policy.ts` default-exports `definePolicy({ discover, authorize, project })`. The
executor applies it on every adapter and on direct calls: `discover` hides an operation from a
caller (calling it by name refuses as unknown), `authorize` refuses a validated call, and
`project` narrows a result before its schema validates it.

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
field issues, `stale`, `limited`, `refused`), `failed` (nothing applied), `applied` (the
mutation committed but its result cannot be disclosed) and `unknown` (a mutation may have
applied). A handler refuses with `throw refuse(message, { reason, issues })`. A client call
resolves `done` and throws an `OutcomeError` carrying the rest; `outcomeOf(error)` reads it.

## Revisions

Each exposed operation has a revision over its kind, scope and input schema, defaults included.
A mutation from the client carries the revision it was built against and is refused as `stale`
when it differs, before anything runs; an unchanged status query keeps working for an old
client.

## Direct calls and the CLI

`worker.call(operation, input, { context })` runs the same pipeline without a request.
`slotform api call --url <rpc> [--operation <name> --input <json>] [--token <t>]` lists what the
caller may discover or calls one operation; its exit status is the outcome (done 0, failed 1,
refused 2, decision 3, applied 4, unknown 5).
