---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

A Form field's `options` take groups (`{ label?, options }`) and values of any shape (numbers, objects, unions of objects, lists), and may be a function of the draft. A field's `when(draft)` leaves it out (not drawn, not required, not sent) while false. The Picker no longer clears its value when its options have not yet loaded it.
