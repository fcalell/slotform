---
"@slotform/api": minor
"@slotform/query": minor
"@slotform/screens": minor
---

Breaking: Generated `SCHEMA` now carries client metadata and query inputs only. It omits mutation inputs, outputs, decisions, summaries, repeatability, selection links and exposure. Use discovery or a trusted worker adapter for full descriptors. Clients still accept full descriptors and send the same contract revision. Regenerate the server before client-only apps.
