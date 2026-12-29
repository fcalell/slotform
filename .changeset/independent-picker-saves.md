---
"@slotform/ui-core": patch
"@slotform/react-ui": patch
---

Multiple-choice pickers keep each pending choice independent. A failed save rolls back only that choice, and pressing a pending choice again no longer sends another save. UI Core's `createActs` now provides `useHeldSet`, also available from `@slotform/react-ui/lib/act`.

Remote pickers show the supplied loading or failure message while searching. The whole search row focuses the input.
