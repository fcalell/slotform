---
"@slotform/api": minor
"@slotform/cli": minor
"@slotform/mcp": minor
---

MCP is opt-in. Add `mcp()` from `@slotform/mcp` alongside `api()`, and import `defineMcp` from `@slotform/mcp/server` in `src/worker/mcp.ts` instead of `@slotform/api/mcp`. Operation exposure, policy and delegated calls are unchanged. Only the MCP plugin installs the MCP server SDK.
