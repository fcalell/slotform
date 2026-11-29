# @slotform/screens

## 0.2.0

### Patch Changes

- bfef2b8: An app's own Better Auth plugin endpoints have screens fixtures: `defineFixtures<AppRouter & AuthEndpoints<typeof callbacks>>` (`AuthEndpoints` from `@slotform/auth/screens-fixtures`) types them at their path under `/api/auth`, and the workbench answers every prefix but the oRPC endpoint's in plain JSON, the wire Better Auth's client reads.
- e0e62c3: The Shell draws no empty switcher region; a touch row's title keeps its reading width and its end group steps under it; a short table column fits its values; one Pane a page draws the breadcrumb trail; a record head's overline is never cut and breaks only between parts; a row's line breaks a URL at its separators and never widens its row; a canvas that opens on a chosen node keeps every other node whole at the pane's start and clear of the zoom stack, and where no pan does that its place wins and the region says so (`data-place-wins`).
- c8e624f: `@slotform/screens/browser` exports `browserProject(env)`, the browser half of a Vitest run over Storybook stories in the shared Chrome, with `PHONE` and `DESKTOP`, and its screenshot takes an `element`, shot as the part of the element's box the viewport shows; `@slotform/screens/settle` exports how a drawn page settles after a mount or a resize. The generated screens Vitest config takes its browser half from `browserProject`.
- cedbe2b: `slotform screens test` runs axe at each width it checks, beside the render walk, and each axe finding names its width; the a11y addon's pass at the restored starting viewport is off. `target-size` passes over a target that a clipping box hides entirely (`AXE_EXCEPTIONS`), and `canvas-open` over a canvas whose chosen node's place won (`data-place-wins`). `shoot` and `drive` run the same axe pass from the injected page code; axe-core is now a dependency of the package.
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
  - @slotform/api@0.2.0
  - @slotform/vite@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/query@0.2.0
  - @slotform/react@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/api@0.1.1
  - @slotform/query@0.1.1
  - @slotform/react@0.1.1
  - @slotform/vite@0.1.1
