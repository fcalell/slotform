---
"@slotform/react-ui": minor
---

`MessageInput` (and a `Thread`'s `composer`) takes `place` and `onPlace`: it reports the text's caret, selection, scroll and focus as they move, and mounts again where `place` says, so an app that keeps its draft past an unmount keeps where the writer was in it too. `TextPlace` is exported from `components/thread` beside `ComposerProps`.
