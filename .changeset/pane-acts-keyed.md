---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

Breaking: A Pane's `acts` are `PaneAct`s, each with a stable `key`, and fold by purpose: a `primary` act or link stands (labelled where the bar has room, else at its icon), the others stand at their icons where the bar is at least `tablet` wide and lead More where it is narrower. The bar's acts and More share one attempt, so an act keeps its busy state as it moves into More and the others wait while it pends. A `LinkAct` may be `primary`. `actsSplit` is gone.
