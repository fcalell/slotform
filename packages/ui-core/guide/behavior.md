# Acts and reads

The traps that the types, the hover hints and the errors do not show.

- **Do not catch a rejection inside `onAct`.** A caught rejection resolves, so the act counts as done: its
  `done` is toasted and its `to` is followed. Let it reject, and the act's host shows the reason.
- **`or` hides a failure.** Use it for what only enriches (a name, a badge, an order). On the content
  itself, a failed read would look like an empty one.
