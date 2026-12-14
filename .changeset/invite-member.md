---
"@slotform/auth": minor
---

`inviteMember(context, body, write)` from `@slotform/auth/runtime` lets your own procedure invite a member as its caller (a session or an MCP agent's grant) and write its own rows; when `write` throws, the invitation is cancelled.
