---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

Breaking: The pointer sizes targets and the space arranges: density follows the primary pointer alone (`(pointer: fine)`), and no layout follows it. The Shell's sidebar, a Table's grid, a Section head's wrapping title, a Diff's gutters and the Dock's bars follow their own width against the split floor (`tablet`), a raised or card Sheet follows the viewport, a Banner stacks by its own width, a docked sheet by its Pane's, and a Row adapts by its own container at every pointer. A Sheet draws both its raised and card forms with one drawer, so crossing the floor while it is open keeps its fields, edits, focus and pending submit. The composer keeps one arrangement at every width; Enter breaks the line in every host and Ctrl+Enter or Command+Enter sends as Send does (new words `sendKeys`, `sendKeysApple`), never while an input method composes. `@slotform/react-ui/lib/media` is no longer exported: an app gives one placement and never branches on the device.
