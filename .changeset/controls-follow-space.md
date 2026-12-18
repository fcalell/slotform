---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

Breaking: Controls follow the space, never the pointer. A Menu, a Picker and the Toolbar's Filters act open a sheet where the viewport is narrower than `tablet` and a popover elsewhere, and a list left open across that crossing stays open; a searching Picker keeps its query, its highlighted option and the focus. The Toolbar folds its filters by its own width and their count (`filtersFold(count, narrow)`). `Rules` keep one arrangement, stacking a rule's terms only where the list is narrow; a form field stacks by its page's width, and a modal sheet is now a page container; the pending row in an `ActionBar` stacks by its own width as a `Banner` does. `DEFINITION_STACKED` is folded into `DEFINITION_BOX`, and `RULE_CARD` is gone.
