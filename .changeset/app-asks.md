---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
"@slotform/query": minor
---

Breaking: An act asks nothing and opens nothing. `confirm`, `sheet` and `close` are gone: the app asks with a component, and the act in it runs when it is pressed. The paths `sheets`, `react/sheets`, `react/confirm` and `secret` of `@slotform/ui-core` are gone, and `Pressing` of `@slotform/react-ui/lib/act`.

Breaking: `@slotform/ui-core` holds only what the components, the plugins and the apps use. The schema-made form of `form`, the task, frame, window and options hooks, the option descriptors and the port's `start`, `submissionOf`, `carry`, `issues`, `schemaOf`, `may` and `warm` are gone. `words` no longer takes the words of the earlier forms and confirmations.
