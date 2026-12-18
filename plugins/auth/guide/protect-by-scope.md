# Protect an operation by scope

An operation that acts on a tenant's data takes its scope, so only members of the organization
above it reach the handler. Work the steps in order; each names the page it needs and ends with
its check.

## 1. Find or declare the scope

An operation on an organization's own rows takes `organization`. An operation on a row of a table
below it takes that table's scope: find it in `src/shared/scopes.ts`, or declare it with
`defineScope`. Page: [scopes](./scopes.md).

**Check:** `slotform generate`, then `pnpm check` passes.

## 2. Set it on the operation

Set `auth: true` and `scope`, give the operation a `z.object` input, and read the rows from the
context, never from an id of the input's own. Add `can` when only some roles may act. Page: api's
operations page (`node_modules/@slotform/api/guide/operations.md`).

```ts
rename: mutation({ auth: true, scope: project, can: ["update", "project"], writes: ["project"], expose: { client: true } })
  .input(z.object({ name: z.string().min(1) }))
  .run(async ({ input, context }) => {
    // update context.project through context.db
  }),
```

**Check:** `pnpm check` passes, and the operation's input requires `projectId`.
