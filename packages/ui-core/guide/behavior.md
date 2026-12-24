# Acts, forms and reads

The traps that the types, the hover hints and the errors do not show.

## Acts and sheets

- **Do not catch a rejection inside `onAct`.** A caught rejection resolves, so the act counts as done: its
  `done` is toasted and its `to` is followed. Let it reject, and the act's host shows the reason.
- **Give a sheet ids, not records.** An act's `sheet` is the element made at the press, drawn away from
  the screen that opened it. A record passed as a prop never updates; a sheet that reads by id does.
- **Navigate before opening the next sheet.** A change of location closes the sheets already open. To open
  one over the new page (from a form's `onDone`), await the navigation, then call `openSheet`.

## Forms

- **A message written in the schema shows only when the server refuses.** Before sending, the form checks
  length, range and format from the JSON Schema and words the issue itself.
- **A plain `.regex()` is checked on the server alone**, since JSON Schema drops the expression's flags.
- **In a refusal's sentence, put a machine name between backticks**
  (``refuse("No project at `apps/billing`", { reason: "invalid" })``) and the field draws it as code.

## Reads

- **`or` hides a failure.** Use it for what only enriches (a name, a badge, an order). On the content
  itself, a failed read would look like an empty one.
- **Do not mount a region on its data's length.** `rows.length > 0 && …` drops the waiting, failed and
  empty states the region draws by itself. Give it the selection.
