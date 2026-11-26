---
"@slotform/screens": patch
---

`@slotform/screens/browser` exports `browserProject(env)`, the browser half of a Vitest run over Storybook stories in the shared Chrome, with `PHONE` and `DESKTOP`, and its screenshot takes an `element`, shot as the part of the element's box the viewport shows; `@slotform/screens/settle` exports how a drawn page settles after a mount or a resize. The generated screens Vitest config takes its browser half from `browserProject`.
