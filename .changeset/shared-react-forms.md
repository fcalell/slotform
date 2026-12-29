---
"@slotform/ui-core": minor
"@slotform/query": minor
"@slotform/react-ui": minor
---

Use `useForm` from `@slotform/ui-core/react/form` to bind a typed draft to existing controls and acts. UI Core uses `@tanstack/react-form@1.33.6` for ordinary values and validation. Put credentials in `privateValues` to keep them out of the form library. Pass a refused field's `focus` to its enclosing `EditRow` to reveal it.

**Breaking for custom bindings:** implement `ReadPort.issues(error)` to return refusal issues in order and `ReadPort.heldBy()` to capture the current act's held-write listener. Apps using the supplied Query provider only need to upgrade the packages together.
