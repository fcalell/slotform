---
"@slotform/react-ui": patch
---

`TextRow.onSave(value, initial)` uses the callback and text from when editing began, so a refreshed record cannot replace the revision under a draft. Validation stays live. `Order.onOrder(next, previous)` supplies the preceding order. Tree expansion and table column choices now persist independently across tabs.

Set `Pane`'s `removal.revision` to close an open confirmation when the reviewed target changes.

`ListRow` and `TextList` allow one list save at a time. Keep typing while it saves, then add or remove a value after it settles.
