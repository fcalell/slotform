---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
"@slotform/query": minor
---

Breaking: An act's command is `send: sent(api.x.y.mutation(), input)` or a local `onAct`, never both, and never both with a `sheet`. A sent act reads its outcome: a refusal in the server's words, a decision owed, a result it could not show, a lost or unknown reply, or nothing applied, and offers Retry only where repeating is proven safe (a failure before the handler, a `limited` refusal, or an unknown outcome of a `repeatable` mutation) while the act stands unchanged; Retry asks its confirmation again. A callback is never retried. Acts in a bar or menu carry a stable `key` (`BarAct`), and the filled act is the one marked `primary`, never the last: pending work, a confirmation and a failure follow the key when acts reorder or fold. A confirmation belongs to the act that asked: it is withdrawn when that act leaves, is blocked or changes its terms, and with no presenter mounted the act runs nothing and says why (`ask` answers `"taken" | "declined" | "unshown"` with `withdraw`). New words: `actUnknown`, `actApplied`, `actDecision`, `confirmUnshown`. `kindOf(act)` takes no position.
