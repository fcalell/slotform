---
"@slotform/api": minor
---

Breaking: a plugin can add an adapter to expose operations to, by declaring its name and options on `Adapters` of `@slotform/api/operation`. `expose` is typed by it, so a wrong option, a misspelled one or an unknown adapter is a type error. The worker's `exposed(adapter)` describes every operation exposed to one adapter and replaces `_schema`, and `callAs(adapter, name, input, { identity, submission, revision, env })` runs one as that adapter, with the refusals every other call has. A descriptor's `expose` holds only the options of the adapter that reads it.
