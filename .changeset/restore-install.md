---
"@slotform/cli": patch
---

`slotform unlink` and `slotform recover` restore installs with local directory overrides without changing the saved lockfile. A project that had no lockfile keeps none. Recovery remembers conflict decisions if installation fails.
