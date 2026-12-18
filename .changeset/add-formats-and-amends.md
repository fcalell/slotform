---
"@slotform/cli": minor
"@slotform/db": patch
"@slotform/auth": minor
"@slotform/expo": minor
---

`slotform add` and `slotform remove` write `slotform.config.ts` formatted, imports sorted into one block. A scaffold may `amend` the app's existing copy: adding auth to an app with a schema adds `export * from "@slotform/auth/schema"` to `src/schema/index.ts`. A change creates every scaffold the added plugins newly contribute, integration scaffolds included. A prompt's `confirm` takes a default. `slotform add auth` in an app with `expo()` asks whether the phone signs in (yes without a terminal). Expo's `nativeModules` slot installs the modules a plugin needs at the installed SDK's versions and lists their config plugins; auth with `expo: true` names the ones `@better-auth/expo` imports. `slotform unlink` leaves no empty `.slotform/`.
