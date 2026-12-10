# @slotform/auth

## 0.3.0

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/screens@0.3.0
  - @slotform/cloudflare@0.3.0
  - @slotform/db@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0

## 0.2.0

### Minor Changes

- e0e62c3: `signInWithGoogleNative` and `signInWithAppleNative` move from `@slotform/auth/expo` to `@slotform/auth/expo/google` and `@slotform/auth/expo/apple`, each importing its SDK statically, so a phone app on the browser flow bundles without either optional peer. `NativeAppleSignInOptions.requestedScopes` is `AppleAuthenticationScope[]`.

### Patch Changes

- bfef2b8: An app's own Better Auth plugin endpoints have screens fixtures: `defineFixtures<AppRouter & AuthEndpoints<typeof callbacks>>` (`AuthEndpoints` from `@slotform/auth/screens-fixtures`) types them at their path under `/api/auth`, and the workbench answers every prefix but the oRPC endpoint's in plain JSON, the wire Better Auth's client reads.
- Updated dependencies [e0e62c3]
- Updated dependencies [bfef2b8]
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [c8e624f]
- Updated dependencies [cedbe2b]
  - @slotform/api@0.2.0
  - @slotform/screens@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/db@0.2.0
  - @slotform/cloudflare@0.2.0

## 0.1.1

### Patch Changes

- 99c0d19: `@slotform/auth/runtime` exports `ScopeLookup`, so an app using auth scopes emits the declarations of its generated `.slotform/worker.ts` and `.slotform/procedure.ts`. `@slotform/biome-config` names Biome `^2.6.8` as an optional peer, the release its `markdown` and `yaml` keys need.
- @slotform/cli@0.1.1
  - @slotform/api@0.1.1
  - @slotform/cloudflare@0.1.1
  - @slotform/db@0.1.1
  - @slotform/screens@0.1.1
