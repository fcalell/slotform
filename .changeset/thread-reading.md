---
"@slotform/react-ui": minor
---

`Thread` takes `reading` and `onReading`: it reports where its log is read as it scrolls (`"latest"`, or the first message in view by its key and how far its top stands above the view's) and mounts again there, through the log's windowing too, so an app that keeps its draft past an unmount keeps the reading position as well. `ThreadReading` is exported from `components/thread`.
