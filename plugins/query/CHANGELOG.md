# @slotform/query

## 0.3.0

### Minor Changes

- 8d60035: The sidebar is one tree of plain places, groups and footer places; a group is plain or switched, and a switched group keeps the viewer on the same place when its option changes. The hidden sidebar peeks from the window's start edge, and touch opens the places in a start-edge drawer. The touch sheet is Base UI's Drawer, the touch picker list its Combobox, the code input its OTPField, Row progress its Progress and Avatar its Avatar. Picker splits into `Picker`, `PickerList` and `PickerSegments`; Table's in-cell edit, Form's steps, Columns' board, Stats' counts, Row's entry and the room density go; `@slotform/ui-core/variants` splits into `@slotform/ui-core/roster/<part>`. The UI is drawn left to right only. A read's options are a union by kind. `query` owns `@tanstack/react-query` and fills the router's context through `useRouterContext`, so a native app with `query` installs it and `react` no longer names it. `@slotform/native-ui` is no longer published. Every rename and removal is a row in `docs/procedures/consumer-migration.md`.

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/ui-core@0.3.0
  - @slotform/react@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
  - @slotform/api@0.2.0
  - @slotform/vite@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/react@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/api@0.1.1
  - @slotform/react@0.1.1
  - @slotform/vite@0.1.1
