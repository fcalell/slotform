---
"@slotform/cli": minor
---

A change never overwrites content it has no record of writing. `add`, `remove`, `init`, `link` and `unlink` journal each file's original bytes and the digest of what they install before they write it; `slotform recover` puts back what it knows, names the rest, and takes `--keep` or `--force` for those. A file edited while a command runs stops the command. `generate`, `dev` and `build` refuse a project an interrupted command left half changed. `link` and `unlink` go through the same journal. A program that could not start is reported as such, apart from one that ran and failed.
