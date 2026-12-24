---
"@slotform/cli": minor
---

Breaking: `slotform add` shows its plan and gets a yes before it installs or changes anything. It reads the new plugin from a temporary directory that links the packages the app already has. Without a terminal it needs `--yes`.
