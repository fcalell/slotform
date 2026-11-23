---
"@slotform/api": patch
"@slotform/vite": patch
---

`.slotform/schema.ts` is written in every app but a client-only one, an empty record where the app has no worker, so a phone app with no routes bundles; Vite's schema stub goes. Vite plugins are named `slotform:`. The optimizer follows a workspace-linked package instead of including it, so its React context is one copy.
