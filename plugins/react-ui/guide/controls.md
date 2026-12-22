# Controls

A control is a field: it takes its `label`, plus the `description`, `optional` and `error` it draws placed alone, and no screen draws a control's name itself (`node_modules/@slotform/ui-core/guide/controls.md` says which control a value takes and when a control draws its field). A control's `value` may be a selection: it paints the control, inert, until its read lands, and follows it until the viewer changes it. Save from `onChange` or, where a keystroke is no save, `onCommit`: return the save's promise and the viewer's value holds while it pends; a refusal puts it back with its reason. This page is what each control takes.

## The field's props

Every `Input` takes these, and `Picker` at its field fit, `PickerList`, `PickerSegments`, `Switch` and `Slider` the `label` and `description`; placed alone (in a `Card`, a `Sheet`'s body, a `Gate`) it draws them around the control.

| Prop | Is |
| --- | --- |
| `label` | the field's name, over the control (a switch at the end of its label's line); in a `Form` or a `Toolbar`, and on a `search` or a `Picker` at `bar`, the accessible name alone |
| `description` | a sentence under the control |
| `optional` | draws the word `optional` under the label |
| `error` | the line under the control, the description staying under the label, a sentence, words or runs (`["No project at ", { code: "apps/billing" }, "."]`), so a machine name in it stands boxed in the mono; a refused save's reason stands there too until the next change |

## Button

One act in three forms: labelled, `href` (a link) and `glyph` (the icon alone).

| Prop | Is |
| --- | --- |
| `label` | the visible text, and in the `glyph` form the accessible name and the tooltip |
| `act` | its kind: `primary` (the accent fill, the default), `danger` (the danger fill), `secondary` (a hairline), `destructive` (the hairline in danger ink), `quiet` (words in the meta ink). The `glyph` form takes `quiet` (the default), `destructive` or `primary` (a glyph on the accent fill, the act its bar is for: a player's Play). A link given an `act` is an anchor in that act's look; without one it is accent ink in the type of its line |
| `fit` | what it sits in: `body` (the default), `field` (full width under a field, or a glyph at a field's end), or `inline`, inside a sentence after its caption ("Didn't get the code? Resend"): its words in the accent ink, underlined, in the sentence's type; a rejection raises a failed toast, and blocked it stands inert in the meta ink |
| `icon` | leads the label, in the label's ink; the glyph in the `glyph` form |
| `count` | follows the label, in the label's ink |
| `blocked` | why the act cannot run, a sentence: it is inert and says so under itself once pressed; a selection paints the act while its read waits and blocks it with the failed sentence once that read ended ([acts](./acts.md#a-blocked-act-from-a-read)). The link form takes none |
| `onAct`, `confirm`, `done`, `to`, `sheet` | the act's wiring, run in that order (`node_modules/@slotform/ui-core/guide/acts.md#the-wiring-is-data`) |
| `href` | makes it a link, an `<a href>`: a new tab, a copied link and a middle click work, a plain click opens the route through the router, and a rest preloads it |
| `glyph` | `true`: the icon alone |

## Input

What is typed or picked, by `kind`.

| `kind` | Is |
| --- | --- |
| `text` | a line of text, the default |
| `search` | a toolbar box with its glyph; it names itself |
| `secret` | a line masked as typed |
| `source` | a line in the mono for what a machine reads (a command, a path): at the field's own fit (placed alone, in a `Form`'s field) it wraps at any character, the box growing by its lines and Enter never starting a second; in a row's entry, a `Rules` term or a `Table` cell it stands at the bar fit, one line |
| `number` | a numeric line, with `unit` |
| `email` | an address line |
| `date` | a day (`<input type="date">`), the value `YYYY-MM-DD` |
| `prose` | many lines, in a box that grows from three |
| `code` | a one-time code, a box per digit |
| `file` | a file chosen or dropped |

A line of text scrolls inside its box and is cut with an ellipsis at rest.

| Prop | Is |
| --- | --- |
| `placeholder` | the hint while empty, never the field's name |
| `onChange` | hears every keystroke |
| `onCommit` | hears the value when the viewer is done: on leaving the field or Enter, only if it changed since focus; Escape puts back the value at focus. A `prose` input commits on leaving it alone, since Enter is a new line |
| `unit` | a `number`'s unit after the value, a word |
| `act` | an icon act at the field's end (copy, reveal, add), which Enter presses except in a `secret`, where Enter commits and only a press runs the act (a Remove) |
| `autoFocus` | focus on mount, the caret at the end, for a field that replaces what the viewer was reading; never one on a form that loads with the page |
| `source` | on `prose`: mono, indentation kept |
| `budget` | on `prose`: a word budget, the count drawn against it, in the error ink once over |
| `length` | on `code`: the digits, a box each |
| `onComplete` | on `code`: hears the code at its last digit. Return the check's promise: the boxes hold the code at rest, disabled under a spinner line, and a refusal stands under them with its reason |
| `accept` | on `file`: the MIME types, families and extensions (`["text/csv", ".har"]`); any other file never reaches `onChange` |

## Picker

The menu pick of one option or of several: a trigger that opens the options in a popover where the viewport is wide and in a sheet where it is narrower than `tablet`, a search leading them past six. Crossing the floor while the list is open keeps it open, with its query, its highlighted option and the focus; nothing is chosen by the crossing.

| Prop | Is |
| --- | --- |
| `options` | flat, or under group labels (`{ label, options }`). An option is `{ value, label, line?, leading?, chip?, blocked? }`: its `leading` a status, an avatar or an icon, its `chip` after its label, its `line` under it, and `blocked` why it cannot be chosen while it is not in the value. An option whose value is `null` is the empty choice |
| `value` | the chosen value; an array picks several, drawn as removable chips |
| `placeholder` | the hint while nothing is chosen. At `field` the label stands over the box; at `bar` the label is the hint |
| `fit` | `field` (the default): the field box under its label; `bar`: a quiet box that reads "label: value", for a toolbar |
| `act` | the act that makes a new option, ending the list under a hairline: an icon act that runs, a sheet it opens, or a link to where it is made |

## PickerList

The options standing in the page: radio rows for one choice (`value` a value or `null`), check rows for several (`value` an array). It takes the field's `label` and `description`.

| Prop | Is |
| --- | --- |
| `options` | as a `Picker`'s; `recommended: true` marks an option with the recommended badge |
| `items`, `option` | rows drawn from a read instead: a function per row region (`value`, `label`, `line`, `recommended`) |
| `headed` | the body of a titled `Section`: it draws no field, the title naming it; it takes no `description` |
| `children` | what stands under the first chosen option |

## PickerSegments

A view switch over a few choices, one chosen: `options` `{ value, label }` in one row that scrolls sideways where it does not fit. It takes the field's `label` and `description`. The tabs of a place are a `Toolbar`'s `tabs`, not segments.

## Switch

Every boolean: `checked` and `onChange`, with the field's `label` and `description`. Placed alone the switch stands at the end of its label's line, the `description` under them.

## Slider

A number along a range. `value` runs from `min` to `max` in `step`s (1 unless set). `unit` is an Intl unit identifier (`minute`, `percent`) formatted after the value in the viewer's locale. `onChange` hears each value as it moves, `onCommit` the one the viewer lets go of (a key's step is one).
