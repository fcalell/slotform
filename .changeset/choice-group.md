---
"@slotform/react-ui": minor
---

**Breaking:** Wrap single-choice rows in `RadioGroup` from `@slotform/react-ui/components/row`. Pass `label`, `value` and `onChange` to the group. In its render function spread `getRadioProps(value)` onto each `Choice` instead of passing `name`, `chosen` and `onChoose`. The selection now follows the latest pending change across sections and stays independent of other groups.

Use `type="checkbox"`, `checked` and `onChange` instead of `several` for independent choices. Pass `onChange={undefined}` for read-only review. Rename trailing display content from `value` to `fact`.
