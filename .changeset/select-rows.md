---
"@slotform/react-ui": minor
---

**Breaking:** Rename `PickRow` to `SelectRow` and `ManyRow` to `SelectRowMulti` in imports from `@slotform/react-ui/components/pick` and in JSX.

On `SelectRowMulti`, keep `onChange(values)` to replace the entire selection or use `onPick(id, selected)` instead to save each choice independently. Only the pending choice waits and rolls back if its save fails. Adding a choice with `turned` now keeps selected IDs missing from the options.
