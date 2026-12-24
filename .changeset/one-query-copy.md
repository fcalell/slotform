---
"@slotform/vite": patch
---

A deduplicated package that an unbundled Slotform module imports is prebundled once, at the app's root, so a screen review and the dev server hold one copy of it: a query given `skipToken` stays idle there too.
