---
"@slotform/react-ui": minor
"@slotform/ui-core": minor
---

An act's `sheet` is a component that renders `ActSheet`: its state and its reads are its own, and the act passes ids. `sheetOf` is gone, and `ActSheetProps` is imported from `@slotform/react-ui/components/sheet`. A row's press opens a sheet with `openSheet(<RecordSheet id={id} />)`. Every open sheet closes when the location changes, and an act inside a sheet with `close: true` closes it once it resolves.
