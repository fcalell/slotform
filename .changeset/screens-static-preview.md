---
"@slotform/screens": minor
---

Breaking: `@slotform/screens` no longer requires `api` or `query`; both are optional peers. A static app previews and tests its routes in the data state with neither installed. With `api`, the workbench answers procedures in all five states as before; with `query`, it waits on the screen's reads. Each reaches the preview through the new `previewParts` slot, whose modules default-export a `PreviewPartFactory` from `@slotform/screens/part`. Story state helpers (`emptyOf`, `holdRead`, `noteUnanswered`) are in `@slotform/screens/answers`.
