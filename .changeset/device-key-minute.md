---
"@slotform/auth": patch
---

A device key's 600 lookups a minute are counted by the minute. They were counted until the key had rested for a whole minute, so a key that kept a live connection open was refused after 600 lookups in all, however slow.
