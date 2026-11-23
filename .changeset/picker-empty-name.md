---
"@slotform/react-ui": patch
"@slotform/native-ui": patch
---

A pick's trigger is named by its label and the words it shows whether it holds a value or not: an empty box's hint ("Choose" in a row, a field's placeholder) and a folded pick of several's count join the label in its accessible name, so axe's label-content-name-mismatch passes on touch.

On the phone a pick's accessibility value is the words its trigger shows, the hint of an empty box included.
