---
"@slotform/auth": minor
---

Breaking: configure sign-in methods once in `auth()`. React apps import `createAuthClient` and `AuthClient` from the generated `.slotform/auth.ts` instead of `@slotform/auth/client`. Call `createAuthClient()` or pass only `{ baseURL }`. Import `hashDeviceKey` from `@slotform/auth/runtime/devices`.

Setup installs the Better Auth peers selected by passkeys, device keys, Expo and MCP authorization. When upgrading or editing methods by hand, install the missing dependencies listed by `slotform inspect` at the versions shown and run `slotform generate`. The MCP server itself needs `mcp()` and `src/worker/mcp.ts`.
