---
"@slotform/vite": minor
"@slotform/cloudflare": minor
"@slotform/react": patch
---

Expose client routing to deployment plugins. Cloudflare serves prerendered React routes as directory indexes instead of falling back to the homepage. Opt into the app's custom domain with `cloudflare({ customDomain: true })`.
