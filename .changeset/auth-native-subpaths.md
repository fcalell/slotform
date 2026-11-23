---
"@slotform/auth": minor
---

`signInWithGoogleNative` and `signInWithAppleNative` move from `@slotform/auth/expo` to `@slotform/auth/expo/google` and `@slotform/auth/expo/apple`, each importing its SDK statically, so a phone app on the browser flow bundles without either optional peer. `NativeAppleSignInOptions.requestedScopes` is `AppleAuthenticationScope[]`.
