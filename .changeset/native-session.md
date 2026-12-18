---
"@slotform/expo": minor
"@slotform/api": minor
---

The phone's API client sends its session: the `src/lib/api.ts` starter's `apiFor(destination, session)` takes the destination's auth client and sends `getCookie()` as the `Cookie` header with `credentials: "omit"`, as Better Auth's Expo client requires. `.slotform/native.ts` re-exports `AppRouter` from the server the app is typed by (`.slotform/worker`, or `.slotform/server` under `api({ server })`, named by the new `api.slots.routerTypes`), and the starter imports it from there.
