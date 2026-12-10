# @slotform/vite

## 0.3.0

### Patch Changes

- @slotform/cli@0.3.0
  - @slotform/api@0.3.0

## 0.2.0

### Patch Changes

- e0e62c3: `.slotform/schema.ts` is written in every app but a client-only one, an empty record where the app has no worker, so a phone app with no routes bundles; Vite's schema stub goes. Vite plugins are named `slotform:`. The optimizer follows a workspace-linked package instead of including it, so its React context is one copy.
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
  - @slotform/api@0.2.0
  - @slotform/cli@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/api@0.1.1
