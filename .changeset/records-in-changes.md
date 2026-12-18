---
"@slotform/api": minor
"@slotform/query": minor
---

An operation names the records it reads or writes: `records: { project: "id" }` maps an entity of `reads` or `writes` to the input field holding the record's id. A change that names a record refreshes that record's queries and every query of the entity as a whole (lists keep gaining a record their filter now matches), and leaves the queries of the entity's other records. The descriptor carries `records` (`{}` when none), so a hand-written descriptor adds it. `invalidateForWrites` takes the records a live change names. A `records` entity outside `reads`/`writes`, or a field outside the input, is a generation diagnostic.
