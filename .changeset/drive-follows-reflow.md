---
"@slotform/screens": minor
---

`slotform screens drive` runs its plan once, in one tab, from the plan's `width` and `mode`; a `{ "resize": <px> }` step changes the size of the same page, so an open interaction is shot through contraction and expansion and a write is never replayed at another size. A plan that names `each` is refused with the migration, and a shot name taken twice at one width fails the plan before it runs.
