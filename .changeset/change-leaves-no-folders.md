---
"@slotform/cli": patch
---

An undone `init`, `add` or `remove` also removes the folders it created and left empty, a finished one leaves no empty `.slotform/`, and `slotform <plugin>` or `slotform <plugin> --help` lists that plugin's commands instead of the global usage.
