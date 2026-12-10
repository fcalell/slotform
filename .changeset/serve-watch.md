---
"@slotform/screens": patch
"@slotform/node": patch
---

`slotform screens serve --watch` serves the web client from Vite's dev server and runs the server under `node --watch`, for working on the app against the seeded server. A served entry reads its public address from `SLOTFORM_SERVE_URL`. A server that stops ends the run with the last lines of its log, and a signal during startup stops the server being started.
