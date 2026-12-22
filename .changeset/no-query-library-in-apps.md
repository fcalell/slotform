---
"@slotform/query": minor
---

An app that imports `@tanstack/react-query` fails its lint: it reads and sends through Slotform, and types a loader's client as `ReturnType<typeof useRouterContext>`.
