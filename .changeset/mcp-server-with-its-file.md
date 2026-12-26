---
"@slotform/api": minor
---

Breaking: `defineMcp` returns the app's MCP server instead of the definition it was given, so an app without `src/worker/mcp.ts` bundles no MCP library, 0.8 MB less. `src/worker/mcp.ts` must default-export what `defineMcp` returns.
