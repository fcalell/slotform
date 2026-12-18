---
"@slotform/query": patch
---

A windowed query whose lifetime is `observed` keeps no previous answer when its input changes. A window refresh reloads its pages two at a time. A query retries once only a failure that may pass (no answer, `limited`, `failed`), never a refusal.
