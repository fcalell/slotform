---
"@slotform/api": patch
"@slotform/expo": patch
---

`slotform dev` starts in an app with both `api()` and `expo()`: the API's route watcher and the phone's route watcher no longer share the name `routes`, which stopped every such dev session at once.
