# Serving MCP

A worker serves MCP clients at `POST /mcp` when `src/worker/mcp.ts` exists. Its default export
holds the instructions an agent reads. An operation is a tool when it declares
`expose: { mcp: true }` and a `summary`, which is the tool description; every other operation is
unknown to MCP, even called by name. `tools/list` lists only what the app's policy
(`src/worker/policy.ts`, [operations](operations.md)) lets the caller discover. It needs
`auth({ mcp: true })` (auth's `mcp-oauth` page): the access token that provider issues is the
only credential `/mcp` accepts. The organization the grant names is optional.

```ts
// src/worker/mcp.ts
import { defineMcp } from "@slotform/api/mcp";

export default defineMcp({ instructions: "Plan and describe a tracking setup." });
```

A tool's name is the operation's dotted router path. Its structured result is the
[outcome](operations.md#outcomes) envelope, advertised as its output schema; any status but
`done` and `decision` is `isError`.

## What generate checks

`slotform generate` refuses the file without `auth({ mcp: true })`, without a routable file in
`src/worker/routes`, and when `api({ prefix })` is `/mcp`. Otherwise the worker mounts the
endpoint, `/mcp` joins `api.slots.routePrefixes`, and `mcp` is a reserved organization slug.
Building the worker refuses, naming the tool, a path that names no operation, a name outside
letters, digits, `_`, `-` and `.` or over 128 characters, an input that is not an object schema
or holds a type JSON Schema cannot (a `bigint`), and a `z.date()` inside a record, tuple,
intersection or lazy schema.

## A call

Each request, in order: a browser `Origin` off the allow-list is `403`; the bearer token is
verified (`401`, `403` and `429` answer with the challenge unchanged, and a refused token draws
the per-IP budget); the body is read, at most 4 MiB (`413`), and a JSON error or a batch is `400`.
The operation then runs in process as the grant's member in the grant's organization, every
middleware included. A cookie authenticates nothing here, and the operation's `reqHeaders` hold
no `cookie` or `authorization`.

- **Input.** The tool's input schema is the operation's whole input as JSON Schema (scope ids and
  pagination included); a `z.date()` is a `date-time` string and arrives as a `Date`.
- **Result.** A plain object is `structuredContent`; any other value is `{ result: value }`. The
  text content is the same JSON.
- **Refusals.** Any status but `done` and `decision` is an `isError` result: a refusal's text is its
  message and issues, any other status a fixed sentence. An unexpected throw is `failed` with no
  message and is logged. An unlisted name is the protocol's invalid-params error.
- **Read-only.** A `query(...)` carries `readOnlyHint`; a `mutation(...)` carries none.
- **Eras.** Clients of protocol 2026-07-28 and of the 2025 era are both served, statelessly:
  nothing is held between requests, GET and DELETE are `405`, and `subscriptions/listen` is
  refused.
- **Instructions.** The worker appends the grant's organization id, which is the only place an
  agent learns it.

## Rules

- A tool that must differ from its operation is a new operation; the file only lists.
- An operation that forwards `reqHeaders` to the auth service finds no session: an agent has no
  cookie. Auth's `inviteMember` invites as the caller instead (auth's organizations page).
- The call's `context.credential` is `{ kind: "delegated", identity }`, and `oauth` is the
  provider's context key; neither is a scope name.

**Check:** `slotform generate`, then an MCP client lists the tools and calls one.
