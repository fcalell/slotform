---
"@slotform/screens": patch
---

`@slotform/screens/browser` exports `browserProject(env)`, the browser half of a Vitest run over Storybook stories in the shared Chrome, with `PHONE` and `DESKTOP`; `@slotform/screens/settle` exports how a drawn page settles after a resize and grows to all it holds for a shot. The generated screens Vitest config takes its browser half from `browserProject`.
