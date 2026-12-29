---
"@slotform/react-ui": minor
---

**Breaking:** Replace `Slider`’s `onMove` and local preview state with a child function receiving `{ value, control }`. Render `control` where the slider belongs and format `value` for the live label. Without a live label, keep using `Slider` without children.

Return the save promise from `onChange`. The handle and label move together through preview, save and rollback. Holding an arrow key commits once on release or blur. Escape cancels a drag without saving.
