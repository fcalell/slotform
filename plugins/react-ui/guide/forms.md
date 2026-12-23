# Forms

A `Form` (`components/form`) takes the procedure it submits and the labels of the fields it shows; the procedure's input schema (`slotform generate` writes it to `.slotform/schema.ts`) gives everything else. This page is what a `Form` and its fields take, how each schema shape draws, and how it commits; when a screen holds a `Form` is `rules.md`, and the shared form model (the schema's checks, the server's refusal, a settings page, a form in a `Sheet` or a `Gate`) is `node_modules/@slotform/ui-core/guide/forms.md`.

```tsx
<Form
  act={api.requests.submit.mutation()}
  given={{ organizationId: organization.id }}
  fields={{
    title: { label: "What should change?" },
    why: { label: "Why?", control: "prose" },
    kind: { label: "Kind of request" },
    dueDate: { label: "By when?" },
  }}
  submit={{ label: "Submit" }}
  onDone={(request) => navigate(`${base}/requests/${request.id}`)}
/>
```

## The form's props

| Prop | Is |
| --- | --- |
| `act` | the procedure the form submits: its input schema gives every field its control, its optionality and its issue line |
| `given` | the input keys the screen supplies (a scope id, a record id), sent and never drawn; a required key that is neither a field nor given throws |
| `fields` | the fields, keyed by the input's keys (a key the input lacks is a type error), in the order they stand ([a field's props](#a-fields-props)) |
| `groups` | `{ title, description?, fields, values?, empty? }[]` in place of `fields`: the fields under bands. A group's `values` are its fields' first values in place of the form's, and a selection of them is the group's own read: its fields paint while it waits, its failure or a missing record stands in their place, and `empty` is the sentence when it is empty, while the other groups and the bar stand |
| `values` | the fields' first values, for a form about a record: a selection paints the controls until its read lands and is the form's `read` unless one is given |
| `read`, `empty` | the form's frame read and its empty sentence |
| `onDone` | hears the output and the input it sent, without its secrets, once the procedure resolves; a promise it returns keeps the submit pending until it settles. Then, where the form stays (on a page, its submit going nowhere), the fields go back to `values`, and a sheet drops its edits as it closes. An `onDone` that fails never reads as a failed send: the fields go back to `values`, so the same answers are not sent twice, and a toast says the result couldn't be shown |
| `subject` | what the form is about where its mutation names no record: another subject is another task (`node_modules/@slotform/ui-core/guide/forms.md#the-record-a-form-edits`) |
| `onEdits`, `restore` | an app's own recovery of unfinished edits (`node_modules/@slotform/ui-core/guide/forms.md#keeping-unfinished-edits`) |
| `after` | a function of the input the fields make now (`given` and each field that holds a value but a secret, as the procedure would take it): the node it returns stands after the fields at the card inset, so a live preview of what the form would send (a bulk edit's before and after) is right with the first values, follows every change and starts over when a sheet reopens, and no screen holds the input in state |
| `can` | the ability the caller needs, `[action, subject]` (`can={["create", "request"]}`), asked in the organization of the route's scope: a caller who may not has the fields disabled and the submit blocked with the word `denied`, and the form paints, inert, until the ability's read lands |
| `locked` | the form cannot be changed and this is the reason ("Only owners change workspace settings."), said once over its fields: every field reads as its value in words and the form has no submit |
| `submit` | `{ label, done, to, destructive, confirm }`: the bar's filled act's words (default "Save"), its toast, its route, the decision asked first, and `destructive` for a form that rejects, abandons or closes something |
| `acts` | the other acts standing in the bar before the submit (a Cancel, a destructive Decline with `confirm`), each an act of any bar ([acts](./acts.md#actionbar)); a `Gate`'s form passes them through |
| `commit` | `"submit"` (the default) or `"field"`: each field sends `given` and its own key as the viewer commits it, and the form draws no bar (`node_modules/@slotform/ui-core/guide/forms.md#a-settings-page-commits-by-field`); with `acts` they stand in a bar of their own under the fields, the last of them filled |

## A field's props

| Prop | Is |
| --- | --- |
| `label` | the field's name over its control, a short phrase; a label that is a question ("By when?") is its own line when it is unanswered |
| `description` | a sentence under the label, which stays when an error shows under the control, a constant or a selection |
| `control` | what the schema cannot say: `mono`, `prose`, `source`, `code`, `secret`, `date`, `list`, `segments`, `lines`, `json`, `file` ([the schema decides](#the-schema-decides-the-control)); the other props a field takes follow it, as the type says: `list` and `segments` take `options` only as a list at hand, `file` alone takes `accept` (required) and `name`, and a file field takes no `options` |
| `options` | the choices of a field the schema does not list (a read of records), or the labels of an enum's members: a list, a selection, or a function of the draft, `(draft) => options`, which narrows them by the fields its `from` names as they change and may answer a read, so the pick paints while it waits (a `list` or `segments` field takes only the list); each form is flat or `{ label, options }[]` groups, each under its label; an option's `value` is the value the field sends (a string, a number, an object), and a chosen value no longer among them is cleared |
| `when` | `(draft) => boolean`, over the keys its `from` names: while it is false the field is not drawn, blocks nothing and is not sent; what it held stands again once it is back on |
| `from` | required beside a `when` or an `options` function: the keys it reads (`from: ["provider"]`), each given or a field before this one, never a secret; the function receives those alone |
| `saved` | on a secret: the server holds one ([the schema decides](#the-schema-decides-the-control)) |
| `empty` | what a pick reads while it holds nothing: an optional pick's empty choice (default "None"), a required pick's placeholder (default "Choose"); say what empty means where "None" would mislead ("Any status") |
| `locked` | the field reads as its value in words, with this reason under its label |
| `budget` | on a `prose` or `source` field: the words it should keep within, counted in its box; the server refuses past it |
| `accept` | on a `file` field, required: the MIME types, families and extensions it takes |
| `name` | on a `file` field: the input's string key that receives the picked file's name, for an input of `{ file, fileName }`; a key the input lacks throws naming the field |

## The schema decides the control

| The schema says | The field draws |
| --- | --- |
| a string | a line of text (`control: "mono"` the line in the mono, `Input kind="source"`, for a machine name a person types: a path, a host, a flag, an identifier, so the value reads as the issue under it quotes it (`node_modules/@slotform/ui-core/guide/face-type.md`, **Type**); `"prose"` many lines, `"source"` many lines in mono, `"code"` the one-time code boxes (`Input kind="code"`, as many as the schema's fixed length: `z.string().length(n)`, else the field throws naming its key; the submit stays blocked until every box is filled), `"secret"` a masked line (an API key, a token; a string the schema marks `writeOnly` is one already): the box is never filled from the server. A field with `saved: true` draws no box but "Saved" with a quiet Replace, which opens the empty box with focus, and a quiet Remove that asks first and then sends the field alone as `null` where the schema takes it, else as the empty string (so the field must be optional or nullable); Enter in the box commits and never removes, and an untouched saved secret is left out of the input), `"date"` a date line; a `format: date` string is one already) |
| an enum, or a string with `options` | one choice: the Select (`control: "list"` the option list, a radio per option; `"segments"` the segmented row, grouped options in one row; both on a field that always holds a value, required or with a schema `default`, since neither has an empty choice, else the field throws naming its key; over the schema's values or an `options` list at hand) |
| a number, an object or a union of objects with `options` | one choice, as a string with `options`: each option's `value` is the value sent, matched to `values` by its JSON |
| a boolean | a switch |
| a number | a numeric line |
| a list of an enum, or of strings or objects with `options` | a pick of several (`control: "list"` the option list, a checkbox per option) |
| a list of strings, numbers, booleans or `null` with `control: "lines"` | a text area, one item per line (each line trimmed, blank lines dropped); the array is sent, each line read as the item type the schema allows (`true`/`false` a boolean, `null` null, a number a number, else the text), and a line that fits none stands as the field's issue ("Line 3 isn't a value this list takes."); `values` joins the array with newlines; empty sends `null` where nullable, else `[]` |
| an object, a list of objects, or any value with `control: "json"` | a mono text area (`Input kind="prose" source`) holding the JSON text, parsed when the form commits (the submit, or the field's commit); a parse error stands as the field's issue, the parser's message and position; the parsed value is sent; `values` pretty-prints with two-space indent; empty sends `null` where nullable, else the key absent where optional (a required field has nothing to send) |
| a date (`date-time`) | a date line (`Input kind="date"`), sent as a `Date` |
| a string with `control: "file"` | a file pick (`Input kind="file"`) over the `accept` the field gives (JSON Schema has no form for it); the picked file is read into the string, as text, or as base64 where the schema entry is `contentEncoding: "base64"` (a `z.base64()`); `name: "fileName"` names the input's string key that receives the picked file's name |
| optional | the pick offers an empty choice; the field left empty is not sent (`null` where nullable), a pick committed empty by field included; in a submit form the word `optional` stands after its label, in the meta ink; a form that commits by field marks no field, optional or required |
| a pick or a switch with a schema `default` (zod `.default()`) | always holds a value, so it is required: it starts on the default, offers no empty choice and carries no `optional` word; only a truly optional or nullable field says `optional` |
| a pick | its trigger is named "label, shown", what it shows being its value, or an empty box's hint (WCAG 2.5.3: the name holds the words the trigger shows, so axe's label-content-name-mismatch passes); one that shows its label alone, or nothing but its chips, is named by its label |
| a pick whose options read failed or is missing | the sentence and Retry stand on one control-high line in the value column, in the trigger's place and level with the label, never a blank trigger with the line under it |
| required | a press of the submit while the field is empty shows "Give the project directory." or "Pick the region." under it (the words `giveField` and `pickField`), naming the field by its label; a value of the wrong type (a number that is not one, a date no calendar has) shows "Check the retry limit." (`checkField`) |

A shape no control draws (an object or a list of objects without `json` or `options`, a list of anything but an enum without `lines`, a union of anything but objects or values) throws naming the key, as does a `lines` or `json` hint the schema does not fit.

## A union input

A procedure whose input is a union of objects told apart by one key (`z.discriminatedUnion("into", [...])`: every member requires the key, each with its own string literal) draws as one form:

- the key that tells the members apart is a pick of the members' values, so `control: "segments"` or `"list"` draws it as a row or a list;
- a key every member has draws once; its members must give it one schema, else the form throws naming the key; it is required where every member requires it;
- a key only some members have stands only while the pick holds one of theirs: off, it is not drawn, blocks nothing and is not sent, as a false `when`, and its own `when` holds besides;
- the picking key stands before the keys it switches, else the form throws naming the key that stands before it; given in `given` instead, it switches them from the start.

`fields` takes every member's keys, and a `when` or an `options` function reads the keys its `from` names of a draft of every member's; `values` and `given` are partial inputs of the union, and `onDone` hears the procedure's own input and output. With the telling key in `given`, only that member's required keys need a field or a given value.

```tsx
<Form
  act={api.requests.change.mutation()}
  fields={{
    into: { label: "Add to", control: "segments", options: [{ value: "draft", label: "My draft" }, { value: "new", label: "A new request" }] },
    requestId: { label: "Draft", options: drafts },
    title: { label: "Title" },
    objects: { label: "Objects", options: objects },
  }}
/>
```

A union with no such key throws "Form: <path> is a union with no key that tells its members apart".
## Change marks

A field of a form about a record (one given `values`) whose value differs from its first draws its change mark after its label: `added` where it was empty and holds a value, `removed` where it held one and is empty (a switch's off is its empty), `changed` otherwise. A form that makes something new marks nothing. The mark follows the same by-value edit the leave asks about, so a value put back drops it; the app passes nothing.

## Fields outside a `Form`

Fields no procedure's input can draw (a step read before the next, a value the screen derives) are held by `useDraft` and stand in a `Draft`, both from `components/form`. While its `edited` is true, leaving the page asks "Discard your edit?"; the filled act of an `ActionBar` inside it, and any act there with a `to`, leaves without asking once it succeeds. An act that shows its refusal beside a field marks the error `placed` and throws it on, so the edit still stands. Which fields are worth the question is [when a sheet asks](./containers.md#when-a-sheet-asks). A setting that saves as it changes, a filter and a pick that only chooses what is shown stand alone, with no `Draft`.

## The bar

A `Form`'s submit is always the bar's filled act, and a `Form` has no quiet form of it. The bar is an `ActionBar` the form draws itself ([acts](./acts.md#actionbar)). The submit stays pressable whatever the fields hold, and is blocked only for a caller who may not send it (`can`). A press with an answer missing or wrong sends nothing, marks every such field and moves focus to the first; the line under the acts counts the fields that stand with an error ("2 answers need attention.").
