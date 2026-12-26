---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
"@slotform/query": minor
---

Breaking: An act's command is `send: sent(api.x.y.mutation(), input)` or a local `onAct`, never both. A sent act reads its outcome: a refusal in the server's words, a decision owed, a result it could not show, a lost or unknown reply, or nothing applied, and offers Retry only where the act is known not to have run (a failure before the handler or a `limited` refusal) while it stands unchanged. A callback is never retried. Acts in a bar or menu carry a stable `key` (`BarAct`), and the filled act is the one marked `primary`, never the last: pending work and a failure follow the key when acts reorder or fold. New words: `actUnknown`, `actApplied` and `actDecision`. `kindOf(act)` takes no position.
