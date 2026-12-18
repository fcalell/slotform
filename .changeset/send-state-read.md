---
"@slotform/ui-core": minor
"@slotform/query": minor
---

Breaking: A send's state is a read: `useMutation(mutation, how)` is the send and `sent`, the latest send as a `Selection` that waits while it is in flight, fails with its refusal and answers its result, drawn by any view or observed with `useQuery`, whose Try again sends the latest input again. `how.key` follows the sends made under one key, and `how.once` sends a mutation that takes no input once for each key. The port's `useSend` takes `how` and returns the send with `sent`; reads gain the `send` kind, which the binding answers from the mutation cache. A hook's send goes through the port's `send`, so one submission id covers a repeated input across acts and hooks.
