---
"@slotform/api": minor
"@slotform/node": minor
---

An app serves its MCP tools to a caller it established itself: `worker.mcp(request, { env, identity })`, or `ctx.mcp(request, identity)` in a Node service, runs them as a delegated identity with the same discovery, projection and refusals as every other adapter. `src/worker/mcp.ts` no longer needs `auth({ mcp: true })`; with it, the worker also answers `POST /mcp` for OAuth-connected clients. `delegated(identity)` and `Identity` are exported from `@slotform/api/runtime` for a direct call as that caller.
