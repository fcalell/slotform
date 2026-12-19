---
"@slotform/cli": minor
"@slotform/api": minor
"@slotform/auth": minor
"@slotform/cloudflare": minor
---

Breaking: Auth's delivery callbacks are required by the methods that use them (`sendOTP` by `emailOtp`, `sendMagicLink` by `magicLink`, `sendInvitation` by `organization`) and no longer scaffolded: the throwing `src/worker/plugins/auth.ts` template and its marker scan are gone, and a plugin's callbacks file is never generated. A missing delivery writes to the console under `SLOTFORM_DEV=1`; anywhere else the server refuses to start, naming each callback and its method. A runtime plugin reports what it lacks through `readiness()`, and the worker export carries the aggregate as `readiness()`; the start refusal reads "the server is not ready". `slotform deploy` reads that readiness from the built worker (`api.slots.builtWorkerReadiness`, which Cloudflare provides by building with `wrangler deploy --dry-run` and running the bundle locally) and refuses before deploying.
