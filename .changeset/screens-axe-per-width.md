---
"@slotform/screens": patch
---

`slotform screens test` runs axe at each width it checks, beside the render walk, and each axe finding names its width; the a11y addon's pass at the restored starting viewport is off. `target-size` passes over a target that a clipping box hides entirely (`AXE_EXCEPTIONS`), and `canvas-open` over a canvas whose chosen node's place won (`data-place-wins`). `shoot` and `drive` run the same axe pass from the injected page code; axe-core is now a dependency of the package.
