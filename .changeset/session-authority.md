---
"@slotform/auth": patch
"@slotform/query": patch
---

An authority recheck cancels any older session fetch first. The session operation checks the session store even when the client asks to use the cookie cache.
