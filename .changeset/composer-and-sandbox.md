---
"@slotform/react-ui": patch
---

`Composer` keeps the text selection and scroll position when the app enables or disables attachments. The field keeps focus if it had it and does not take it back after you move away.

A failed `Sandbox` immediately stops listening, clears its timers and discards any unused press. Keeping it mounted no longer extends the wait before another page can open.
