---
"@slotform/cli": minor
"@slotform/react-ui": minor
"@slotform/vite": minor
"@slotform/db": minor
"@slotform/cloudflare": minor
---

A plugin contributes to another plugin's slots through `slotsOf<typeof owner>("owner")` without loading the owner's package, so React UI's tie to Screens, Vite's to API and the database's to Cloudflare, Node and Screens are optional peers: a React UI site installs no API, oRPC, Hono, Drizzle or CASL. The CLI reads the Slotform package closure from the manifests, `slotform link` maps the checkout's packages from its workspace and refuses a build older than its sources, and a scaffolded `check-types` is `tsc -b` for every layout. Cloudflare's local state directory is its `localState` slot.
