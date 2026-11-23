---
"@slotform/cli": patch
---

`slotform link` and `slotform unlink` take every Slotform app of the install root together, listed by pnpm, with one backup of the root's yaml and lockfile at the root. An app's `pnpm-workspace.yaml` exempts `@slotform/*` from pnpm's `minimumReleaseAge`, so a consumer moves to a release the day it is published.
