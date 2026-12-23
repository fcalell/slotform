---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
"@slotform/query": minor
---

Breaking: A form or a sheet is one task, docked or modal, bound to its caller, scope, operation and subject. Another subject under edits asks before it turns, and a lost caller drops them. A form's edits have one owner, on TanStack Form: an edit draws its own field and those that name it in `from`, which an `options` function or a `when` now needs. A record that changed under edits offers the latest or the edits before anything is sent, and field saves queue, each on the revision the last produced. `onEdits` and `restore` let an app keep unfinished edits. A sheet with no form takes `subject`, and `submit` takes `confirm`.

Breaking: A secret (a `writeOnly` string, or `control: "secret"`) is held outside the form's values for one send, and no preview, `onDone`, kept edit, cache, label or message holds it. A saved one is `saved: true` on the field, never a masked value in `values`; the word `savedEndsIn` is `savedSecret`. A query that takes a `writeOnly` input throws.
