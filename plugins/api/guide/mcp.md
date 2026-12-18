# Serving MCP

`src/worker/mcp.ts` makes the app's operations MCP tools. Its default export holds the
instructions an agent reads. An operation is a tool when it declares `expose: { mcp: true }` and a
`summary`, which is the tool description; every other operation is unknown to MCP, even called by
name. `tools/list` lists only what the app's policy (`src/worker/policy.ts`,
[operations](operations.md)) lets the caller discover.

```ts
// src/worker/mcp.ts
import { defineMcp } from "@slotform/api/mcp";

export default defineMcp({ instructions: "Plan and describe a tracking setup." });
```

The tools reach a caller by one of two entries. Both run the same tools for a delegated caller,
with the same discovery, projection and refusals as the client, the CLI and `worker.call`.

- **An MCP client the user connected.** With `auth({ mcp: true })` (auth's `mcp-oauth` page) the
  worker answers `POST /mcp`, and the access token that provider issues is the only credential it
  accepts. The call acts as the grant's member in the grant's organization.
- **A caller the app established.** `worker.mcp(request, { env, identity })` serves one MCP request
  to an identity the app itself vouches for, such as an agent acting for its owner on a socket only
  that agent reaches. A Node service has it as `ctx.mcp(request, identity)` (node's
  `services.md`). The app answers for the listener: whoever reaches it acts as `identity`, so it
  never serves this on a listener anyone else reaches. Without `auth({ mcp: true })` the worker has
  no `/mcp` route, and this is the only entry.

```ts
import type { Identity } from "@slotform/api/runtime";

const agent = (assignment: string): Identity => ({
  user: { id: `agent:${assignment}` },
  session: { id: `agent:${assignment}`, assignment },
});

const response = await ctx.mcp(request, agent("research"));
```

An identity is `{ user, session }`, what operations read as `context.user` and `context.session`.
The policy tells the caller apart by `context.credential`, `{ kind: "delegated", identity }`, and
decides what it discovers, what it may run and what it reads back. Revoking a delegation is the
policy's to answer: an operation the identity may no longer see is `unknown`, one it may see but no
longer run is a refusal. A `session.activeOrganizationId` names the organization the instructions
announce.

A direct call as the same caller passes `delegated(identity)` from `@slotform/api/runtime` as the
context's credential: `worker.call(operation, input, { context: { ...(await
worker.jobContext(env)), credential: delegated(identity) } })`.

A tool's name is the operation's dotted router path. Its structured result is the
[outcome](operations.md#outcomes) envelope, advertised as its output schema; any status but
`done` and `decision` is `isError`.

## Tools defined at run time

An app whose tools change while it runs, such as the verbs an installed extension adds, serves
them beside its operations through `tools` in the same file: `list(context)` names the tools the
caller in `context` may see, and `call(context, name, input)` runs one as that caller and answers
with an [outcome](operations.md#outcomes), refusing a name it does not serve as `unknown`. The
provider decides who sees and runs its tools; the app's policy does not run for them. An
operation's name always reaches the operation, and the provider listing one, or a name outside
the MCP alphabet, fails the listing.

```ts
export default defineMcp({
  instructions: "Plan and describe a tracking setup.",
  tools: {
    list: (context) => extensionTools(context),
    call: (context, name, input) => runExtensionTool(context, name, input),
  },
});
```

## What generate checks

`slotform generate` refuses the file without a routable file in `src/worker/routes`, and, with
`auth({ mcp: true })`, when `api({ prefix })` is `/mcp`. With `auth({ mcp: true })` the worker
mounts `POST /mcp`, `/mcp` joins `api.slots.routePrefixes`, and `mcp` is a reserved organization
slug. Building the worker refuses, naming the tool, a path that names no operation, a name outside
letters, digits, `_`, `-` and `.` or over 128 characters, an input that is not an object schema
or holds a type JSON Schema cannot (a `bigint`), and a `z.date()` inside a record, tuple,
intersection or lazy schema.

## A call

On `/mcp`, a browser `Origin` off the allow-list is `403`, then the bearer token is verified
(`401`, `403` and `429` answer with the challenge unchanged, and a refused token draws the per-IP
budget). On either entry the body is read, at most 4 MiB (`413`), and a JSON error or a batch is
`400`. The operation then runs in process as the delegated identity, every middleware included. A
cookie authenticates nothing here, and the operation's `reqHeaders` hold no `cookie` or
`authorization`.

- **Input.** The tool's input schema is the operation's whole input as JSON Schema (scope ids and
  pagination included); a `z.date()` is a `date-time` string and arrives as a `Date`.
- **Result.** A plain object is `structuredContent`; any other value is `{ result: value }`. The
  text content is the same JSON.
- **Refusals.** Any status but `done` and `decision` is an `isError` result: a refusal's text is its
  message and issues, any other status a fixed sentence. An unexpected throw is `failed` with no
  message and is logged. An unlisted or undiscoverable name is the protocol's invalid-params error.
- **Read-only.** A `query(...)` carries `readOnlyHint`; a `mutation(...)` carries none.
- **Eras.** Clients of protocol 2026-07-28 and of the 2025 era are both served, statelessly:
  nothing is held between requests, GET and DELETE are `405`, and `subscriptions/listen` is
  refused.
- **Instructions.** The worker appends the caller's organization id, which is the only place an
  agent learns it.

## Rules

- A tool that must differ from its operation is a new operation; the file only lists.
- An operation that forwards `reqHeaders` to the auth service finds no session: an agent has no
  cookie. Auth's `inviteMember` invites as the caller instead (auth's organizations page).
- `context.credential` and `oauth` (the provider's context key) are not scope names.

**Check:** `slotform generate`, then an MCP client lists the tools and calls one, through `/mcp` or
through the app's own listener.
