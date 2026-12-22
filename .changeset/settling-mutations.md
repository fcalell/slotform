---
"@slotform/api": minor
---

A mutation declared `settles: true` (a cancel, a withdrawal) stays reachable from a client of an earlier release, where any other mutation answers `stale`.
