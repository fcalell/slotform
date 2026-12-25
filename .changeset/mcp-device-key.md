---
"@slotform/api": minor
"@slotform/auth": minor
---

`POST /mcp` takes a device key: with `devices: true` and `src/worker/mcp.ts`, an MCP client sends `Authorization: Bearer <key>` and its calls run as that device. `mcp: true` is needed only for clients that sign in through the browser.
