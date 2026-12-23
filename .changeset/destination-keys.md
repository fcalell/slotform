---
"@slotform/expo": minor
"@slotform/query": minor
"@slotform/ui-core": minor
---

Breaking: A destination's `key` names its whole origin, scheme and port included, so no two servers share a secure-store entry, and a production build refuses a server that is not `https`. `DestinationContext` tells `QueryProvider` which server the app talks to, and another server is another caller.
