---
"@slotform/node": minor
---

`node({ hostPackages: ["better-sqlite3"] })` leaves a package the host provides out of `dist/server/`. The names of bundled threads no longer depend on the folder the app is built in, so two machines build the same output.
