---
"@slotform/cli": minor
"@slotform/react": minor
"@slotform/vite": minor
---

`.slotform/outputs.json` names one completed generation. `slotform generate` stages its files, marks the set incomplete before it replaces the first one, and publishes the generation once every file, the route tree and the operation schema included, matches its digest. A generation that fails puts the last completed one back; one that is killed leaves a set that `slotform inspect` and a Vite build refuse and the dev server does not serve, and `slotform build` stops when the files change while it reads them. `@slotform/cli/outputs` exports `completedGeneration()` and `generationSettled()` for a tool that reads generated files, and a `GeneratedFile` another tool writes too says `rewritten: true`. The `@slotform/cli/write-artifact` export is gone.
