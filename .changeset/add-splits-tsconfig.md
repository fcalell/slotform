---
"@slotform/cli": patch
---

The tsconfig files are the CLI's starter files. Adding a worker (`api` or `db`) to a web or native app splits a single `tsconfig.json` into the solution over `tsconfig.app.json` and `tsconfig.worker.json`, carrying the app's own compiler options into the app project, so `check-types` passes after `add`. An existing project gains the includes, `paths` and `types` the configured plugins need.
