# Content: toolbars, rules and threads

The `Toolbar` over a list, `Rules` and a `Thread`. Each takes its data as props and, given a selection, is the frame of its own read. A `Section` of rows is [section](./section.md), a `Table` [table](./table.md), the drags between them [drag](./drag.md), and the parts that read as a block [blocks](./blocks.md). This page is what each takes.

## Toolbar

The strip over a list.

- `tabs`: `{ label, href }` views, the one the location selects marked.
- `scopes`: a `Picker`'s own props with a `value` always chosen, the account, lead or repo the list is read in. They stand after the tabs as bar picks at every width (a line of their own where the toolbar is narrower than `tablet`), never fold into Filters and never become a removable chip: the current scope stays apparent while the filters fold.
- `search`: `{ value, onChange, placeholder? }`. Absent, the strip has none.
- `filters`: a `Picker`'s own props (`label`, `options`, `value`, `onChange`; an array `value` picks several). Two or fewer stand beside the acts; three or more fold behind one Filters act that counts those set; where the toolbar itself is narrower than `tablet` every filter folds and the act is its glyph alone. The set filters stand as chips under the bar whenever they are folded. The pointer never folds them.
- `chips`: `{ label, family, onRemove }`, the applied filters of the app's own, in a row under the strip.
- `children`: the acts at the bar fit, never a filled act, a scope or a filter: the create act is the page's.

## Rules

Rows of inline terms. `rules` is a list of `{ id, terms, onRemove?, error? }` with `terms` a pair (`from`, `to`) or a condition (`field`, `operator`, `value`); `add` is the act that ends the list. A value term is one of `pick`, `picks`, `either` (a pick or a typed value), `on` (a switch after its label), `amount` (a slider under its label and value) or `choice` (a radio group of a few choices). A rule's `error` stands under its row and is read as the description of the row's group, the terms named by the row. A rule is one row while the list is wide enough for its terms side by side (`rulesOneRow`); narrower, its terms stack in the same order with Remove kept on the last term's line. The pointer never changes the arrangement.

## Thread

A conversation: `items` drawn through `message`, over a `composer`.

- `message`: regions each reading only its item: `key`, `author`, `name`, `body`, `at`, `attachments`, `from`, `streaming`, `onOpen`, `detail`.
- `composer`: `value`, `onChange`, `attachments`, `onAttach`, `onDetach`, `placeholder`, `notice`, `working`, `onSend`, `onStop`, `disabled`. An attached image's file carries `src`, an object URL to draw it from before it is uploaded; it stays until you revoke it (`URL.revokeObjectURL(file.src)`) once you drop the attachment. A `file` `Input`'s file carries no `src`. Enter breaks the line in every host; Ctrl+Enter (Command+Enter on Apple systems) sends as Send does, with the same availability and pending state, and never while an input method is composing. The composer keeps one arrangement at every width, so the draft, caret and focus carry through a resize.
- `sheet`: docks in the input's place.
- `replying`: a reply from the other author is on its way; the loaded log ends on a waiting message of theirs until it is cleared.
- `reply`: the turn being written, a stream the app declares (`node_modules/@slotform/query/guide/pages-and-streams.md`). It draws after the items and steps aside once the last item has its key.
- `empty`: the sentence, and the act that makes the first message.
- `reading` and `onReading`: where the log is read. `onReading` hears it as the log scrolls, `"latest"` at its end or `{ key, offset }`, the first message in view and how far its top stands above the view's; given back as `reading`, the log mounts again there, windowed or not, and at the latest when that message is gone. Keep it beside the draft (the composer's `place` and `onPlace` do the same for the text), so a conversation left and opened again reads from where it was.

```tsx
<Pane title="Chat" fill>
  <Thread
    items={log}
    message={{ key: (m) => m.id, author: (m) => m.who, body: (m) => m.text }}
    composer={{ value: draft, onChange: setDraft, onSend: send }}
  />
</Pane>
```

Where the composer docks in a `Pane`'s foot: [pane](./pane.md#the-foot).
