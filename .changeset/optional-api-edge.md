---
"@slotform/expo": minor
"@slotform/cloudflare": minor
---

`@slotform/api` is an optional peer of expo and cloudflare. An Expo app without `api()` installs no server packages, generates no `.slotform/native.ts` and no `DestinationRoot`, and gets `src/lib/api.ts` only with `query()`. Cloudflare reads the API through one private `served` slot that is empty without `api()`.
