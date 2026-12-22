---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

A `Form` stands each label over its control with the description under the label and the error under the control, and is never wider than a sheet. Its submit stays pressable: a press marks every missing or wrong answer, moves focus to the first and counts them in the bar (`attendAnswer`, `attendAnswers`). A typed value's issue shows as the viewer goes on to another field, goes as soon as the value is right, and shows again only on the next leave or press. A send clears the last send's refusals, a failure after a send that landed no longer reads as a failed send or invites a second one, and a sheet drops its values as it closes. `Form` takes `locked`, the one reason its fields read as words. A pick of several with `control: "list"` draws checkboxes while it holds nothing. A `prose` or `source` field takes `budget`, the words its box counts against. The form model's bar gives `note` in place of `onBlocked`, and `leftWith` is gone. A form over a union whose telling key is `given` no longer asks for the other members' required keys. Escape in an open searchable `Picker` closes its list alone, never the sheet under it.
