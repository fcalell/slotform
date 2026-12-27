---
"@slotform/api": minor
"@slotform/auth": minor
"@slotform/cli": minor
"@slotform/query": minor
"@slotform/screens": minor
"@slotform/ui-core": minor
---

Init and add resolve required peers before loading plugins. Apps no longer need to install Better Auth, CASL, oRPC or entities for Slotform. Use `hashDeviceKey` from `@slotform/auth/runtime` for device key lookups. Screens uses the API plugin's transport when previewing operations.
