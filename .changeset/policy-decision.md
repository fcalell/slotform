---
"@slotform/api": minor
"@slotform/node": minor
---

A policy's `authorize` may answer a mutation with `decide(value)`, its own next step (an approval to ask for), validated against the policy's `decision` schema, which every mutation's description and MCP output schema carry. `callByName` on the worker and `call` on a node service run an operation by its dotted name through the same policy.
