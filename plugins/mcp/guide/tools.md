# MCP tools

Add `mcp()` alongside `api()`. In `src/worker/mcp.ts`, describe what the server offers:

```ts
import { defineMcp } from "@slotform/mcp/server";

export default defineMcp({ instructions: "Review projects and their current status." });
```

Without this file the plugin mounts nothing. Define at least one route in `src/worker/routes`. Each operation offered as a tool needs `expose: { mcp: true }` and a `summary`. Its input must be an object or absent. The API policy still decides which tools a caller can discover and run.

- **HTTP:** `POST /mcp` is mounted only when Auth enables device keys or MCP OAuth grants. An MCP call has no cookie. An operation that forwards `reqHeaders` to Better Auth finds no session there. Use `context.user`, and `inviteMember` to invite.
- **Your own listener:** `worker.mcp` and the Node service's `mcp` trust the identity you pass. Authenticate the caller before delegating the request. This works without exposing an HTTP route.
