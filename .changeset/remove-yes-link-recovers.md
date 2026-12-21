---
"@slotform/cli": patch
---

`remove` without a terminal refuses unless `--yes` is passed. A `link` whose install fails puts the manifests, workspace file and lockfile back as they were before any link and drops the link record, so the next `link` starts clean.
