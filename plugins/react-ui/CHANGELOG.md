# @slotform/react-ui

## 0.3.0

### Minor Changes

- 8d60035: The sidebar is one tree of plain places, groups and footer places; a group is plain or switched, and a switched group keeps the viewer on the same place when its option changes. The hidden sidebar peeks from the window's start edge, and touch opens the places in a start-edge drawer. The touch sheet is Base UI's Drawer, the touch picker list its Combobox, the code input its OTPField, Row progress its Progress and Avatar its Avatar. Picker splits into `Picker`, `PickerList` and `PickerSegments`; Table's in-cell edit, Form's steps, Columns' board, Stats' counts, Row's entry and the room density go; `@slotform/ui-core/variants` splits into `@slotform/ui-core/roster/<part>`. The UI is drawn left to right only. A read's options are a union by kind. `query` owns `@tanstack/react-query` and fills the router's context through `useRouterContext`, so a native app with `query` installs it and `react` no longer names it. `@slotform/native-ui` is no longer published. Every rename and removal is a row in `docs/procedures/consumer-migration.md`.

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/ui-core@0.3.0
  - @slotform/screens@0.3.0
  - @slotform/react@0.3.0
  - @slotform/auth@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Patch Changes

- 97df5ac: A Pane bar too narrow for its title's floor, the context pick whole and its acts moves the context pick to the first row of More, which opens the same list, from `contextWhole` and the new `context-whole:` container variant.
- 34c1b38: A pick's trigger is named by its label and the words it shows whether it holds a value or not: an empty box's hint ("Choose" in a row, a field's placeholder) and a folded pick of several's count join the label in its accessible name, so axe's label-content-name-mismatch passes on touch.
  
  On the phone a pick's accessibility value is the words its trigger shows, the hint of an empty box included.
- e0e62c3: The Shell draws no empty switcher region; a touch row's title keeps its reading width and its end group steps under it; a short table column fits its values; one Pane a page draws the breadcrumb trail; a record head's overline is never cut and breaks only between parts; a row's line breaks a URL at its separators and never widens its row; a canvas that opens on a chosen node keeps every other node whole at the pane's start and clear of the zoom stack, and where no pan does that its place wins and the region says so (`data-place-wins`).
- d481888: A checkbox is a block-level flex box, so inside its block field wrapper it stands centred on its host: a Table's tick boxes no longer sit 2 to 3 px above their cell's centre.
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [bfef2b8]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
- Updated dependencies [c8e624f]
- Updated dependencies [cedbe2b]
  - @slotform/vite@0.2.0
  - @slotform/auth@0.2.0
  - @slotform/screens@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/react@0.2.0

## 0.1.1

### Patch Changes

- Updated dependencies [99c0d19]
  - @slotform/auth@0.1.1
  - @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/react@0.1.1
  - @slotform/screens@0.1.1
  - @slotform/vite@0.1.1
