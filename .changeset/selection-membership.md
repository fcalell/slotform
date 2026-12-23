---
"@slotform/ui-core": minor
"@slotform/query": minor
"@slotform/react-ui": minor
---

Breaking: "Select all" picks what the server counted. `Table`'s `choose` takes `all`, the selection read of the mutation the acts send, and `revision`, a row's revision; a `Picked` is `{ ids, revisions? }` or `{ query, except, snapshot, count }`, `selectionOf(picked)` is what the mutation takes and `pickedCount(picked)` its size. Without `all` the head tick picks the rows loaded, and a pick whose query is no longer the read's is cleared. `ActionBar`'s `chosen.of` is left out until the server has counted. `chosenWhere` is gone.
