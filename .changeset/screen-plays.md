---
"@slotform/screens": minor
---

A screen story can carry a play: the app's `src/app/plays.ts` default-exports `definePlays({ [routeId]: { [state]: play } })` (`@slotform/screens/plays`), and `slotform screens test` runs each on its screen's story in the app's own router, handed the canvas and the runner's `host`, before the screen's checks and shots. The plays file joins every screen story's import graph.
