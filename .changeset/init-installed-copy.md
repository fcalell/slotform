---
"@slotform/cli": patch
---

`slotform init` run from a CLI other than the one it installs (`pnpm dlx`, a global install) no longer fails with "Slot 'cli:guide' is defined twice": it installs `@slotform/cli` first, and the installed CLI selects the plugins, asks their questions and scaffolds, in one change.
