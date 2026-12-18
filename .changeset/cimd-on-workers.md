---
"@slotform/auth": patch
---

An MCP client known by its metadata document connects on Cloudflare Workers: the metadata transport no longer builds a `Request` from the CIMD plugin's `redirect: "error"` init, which workerd refuses, so the document was never fetched there. It fetches with `redirect: "manual"`, and a redirect answers as a non-200 the plugin refuses.
