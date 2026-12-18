---
"@slotform/auth": minor
"@slotform/cloudflare": minor
"@slotform/node": minor
---

Auth reaches Cloudflare, React and Screens, Cloudflare reaches Vite and Screens, and Node reaches Vite and Screens through `slotsOf` references, and those packages (with Node's Query, which only `@slotform/node/client` and `/live` use) are optional peers: an app installs them only when it configures them. Screens keeps Query: its settle check reads Query's stream marker.
