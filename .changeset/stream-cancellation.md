---
"@slotform/api": patch
"@slotform/query": patch
---

Cancelling a stream during admission prevents its handler from running. Cancellation also stops further frames. Stream reads count UTF-8 bytes and retain only the latest whole chunks within both limits, even when one chunk exceeds the byte limit.
