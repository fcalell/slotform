---
"@slotform/api": minor
---

Breaking: An app defines operations at run time with `src/worker/provided.ts`, which default-exports `defineProvided({ operations })`: each is a `query(...)` or `mutation(...)` and runs through the executor's one pipeline (discovery, input validation, steps, authorization, the handler, projection and result validation) on MCP and direct calls. `defineMcp`'s `tools` provider, `McpProvider` and `McpProvidedTool` are removed; serve run-time tools as provided operations exposed to MCP.
