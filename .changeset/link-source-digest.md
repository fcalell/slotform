---
"@slotform/cli": patch
---

`slotform link` decides whether a checkout's package is built from its sources' content: each build records a digest of the `src/` it compiled in `dist/.source-digest`, so a build Turbo replays from its cache, or a file touched without change, no longer reads as stale, and an edit after the build still refuses.
