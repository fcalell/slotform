# Acts, the ActionBar and toasts

How the web draws an act: the `Act` type, the `ActionBar`, the chosen bar over ticked rows, and `toast()`. What an act carries and the order it runs in is `node_modules/@slotform/ui-core/guide/acts.md`; a sheet it opens is `node_modules/@slotform/ui-core/guide/sheets.md`; which acts stand together is `rules.md`.

## The act

The web `Act`, `IconAct` and `MenuEntry` are `lib/act`: ui-core's `Act` plus `sheet`, an element opened by the press in place of `onAct` (or, beside a `send`, a function of that send): a component of yours that renders `ActSheet` ([containers](./containers.md#sheet)), its state its own and its reads its own, the act passing only ids (`sheet: <InviteSheet organizationId={id} />`). `ActSheet` types its form's procedure. The root container's sheet outlet draws the sheet the press opens and closes every open sheet as the location changes; an act inside the sheet with `close: true` closes it once it resolves. A row's press opens its sheet with `openSheet(<RecordSheet id={id} />)` from `@slotform/ui-core/sheets`.

| Import | From |
| --- | --- |
| `Act`, `BarAct`, `IconAct`, `MenuEntry` | `@slotform/react-ui/lib/act` |
| `sent(mutation, input)` | `@slotform/ui-core/form` |
| `ActSheet` | `@slotform/react-ui/components/sheet` |
| `refusal(error)` | `@slotform/query/acts` |
| `useAct(where)` (`@slotform/react-ui/lib/act`), `useActs`, `useDraft` | `@slotform/ui-core/react/acts` |
| `confirm(confirmation)` | `@slotform/ui-core/react/confirm`, for a decision no act starts |
| `toast` | `@slotform/react-ui/lib/toast` |

The pending look's delay is `--act-delay` (`tuned.actDelay`, `@slotform/ui-core/paint`).

### A blocked act from a read

Every act's `blocked` (and its `label`) takes a string or a selection, everywhere an act stands, such as an ability's answer (`blocked: rules.select((a) => (a.can("ship", "Release") ? undefined : "Only a lead ships."))`, `node_modules/@slotform/query/guide/abilities.md`), and the whole act or a more menu may be one selection; a lone `Button` takes it as its `blocked` prop. Each act paints while its own read waits and stands blocked with the failed sentence once that read failed or went missing, never a false yes; in a bar the other acts stand as they are.

| Where it stands | While its read waits | Once it ended |
| --- | --- | --- |
| A labelled act (an `ActionBar`'s, a `Gate`'s, a `Sheet`'s `submit`, a `Form` bar's, a `Banner`'s, a `Canvas`'s, `Rules`' `add`, a toast's, `empty.act`, a lone `Button`) | its box painted at its kind | the act blocked, its label and reason the failed sentence |
| An icon act (a `Pane`'s, a `Section`'s, a row's, a lone glyph `Button`, an `Input`'s) | the glyph's box painted | the alert glyph, blocked, named by the failed sentence |
| A more menu (an act folded into one stands as it would in the bar) | the menu's act painted | one blocked item, its reason the failed sentence |
| A `Picker`'s or the Shell switcher's `act`, ending the options | its row painted, inert | the alert glyph and the failed sentence, blocked |
| An inline `Button` (underlined words in a sentence) | its words, inert | the failed sentence, inert |

A `Picker` option's `blocked` takes a selection too, as its `label` and `line` do. The `act` of a pick inside a rule's terms or a record head's fact stays a constant: those picks are descriptors (`OptionPick`), which hold no reads.

## ActionBar

`@slotform/react-ui/components/action-bar`: the acts that close a block ([rules](./rules.md#a-records-decision-is-an-actionbar)), or that apply to the rows chosen in a list.

| Prop | Is |
| --- | --- |
| `acts` | `BarAct`s, each an `Act` or a `LinkAct` with its `key`, in reading and Tab order; the one `primary` act is filled, and equal choices have none; a `LinkAct` (a Back, a way home) is a quiet anchor; any act may wait on a read ([above](#a-blocked-act-from-a-read)), painting or ending alone |
| `chosen` | `{ count, of, members, noun?, onAll?, report? }`: the bar is a chosen bar ([the chosen bar](#the-chosen-bar)) |
| `pending` | `{ sentence, until?, act? }`: the server works on a decision, and a pending bar stands in the bar's place at the bar's height, so nothing below it moves; `until` fills a track toward the end and shows the time left (unset, a spinner turns), and `act` is the one hairline act beside it |

```tsx
<ActionBar
  acts={[
    { key: "decline", label: "Decline", send: sent(api.requests.decline.mutation(), { id }), destructive: true, confirm },
    { key: "approve", primary: true, label: "Approve", send: sent(api.requests.approve.mutation(), { id }), done: "Approved" },
  ]}
/>
```

One rule lays out every bar, by the width of the block it closes and never the viewport (the `acts` container): up to the auth column's width (a `Gate` step, a sheet on a phone) the acts stack across the block, one a row in reading order; wider (a desktop sheet, a page's form) they stand at their own width at the block's end in reading order, wrapping to a further row only when the line cannot hold them. An empty state's act stands across a column at the empty width the same way.

The bar holds its acts' attempt (`node_modules/@slotform/ui-core/guide/acts.md#an-act-holds-its-attempt`) by key, its outcome in the line under the acts, ending with Retry or Check where the outcome allows one. A blocked act waits for a touch: inert and silent until it is pressed, or until its form or sheet has taken input, then its reason stands in the line under the acts, at the filled act's edge. The line stands only while it says something, so it leaves with the reason.

A `Form`'s `submit` and `acts` and a `Sheet`'s foot draw this bar themselves; give a bar of your own only where no form or sheet stands, and for the rows a `Table` ticks.

## The chosen bar

An `ActionBar` with `chosen` in the `Pane`'s `foot` holds the acts that apply to a `Table`'s ticked rows ([table](./table.md#choosing-rows)).

| `chosen` field | Is |
| --- | --- |
| `count` | the rows ticked (`pickedCount(picked)` of `@slotform/ui-core/list-state` for a `Picked`) |
| `of` | the rows the acts may reach, the server's count of them; left out until it is known |
| `members` | which rows are ticked, as the acts apply them: the ids, or a query with its exceptions and the snapshot reviewed (`Picked`). Every act in the bar is bound to it, so a confirmation open while it changes is withdrawn even at the same count, and the changed rows are reviewed afresh. The act sends `selectionOf(picked)`; a selection whose rows changed on the server, or reviewed over fifteen minutes ago, is refused as `conflict` and applies nothing |
| `noun` | a plural word naming them: "N of M promotable chosen" |
| `onAll` | hears the set to choose: `true` for every row that can be ticked, `false` for none |
| `report` | reads, from what an act over the members resolved with (a mutation's result or a callback's value), how each ended: `{ applied, untouched, unknown }` (a `MemberReport`, which `eachMember` in `@slotform/api/lib/chosen` returns), each a list of the names the line reads. Where any member was left untouched or its outcome is unknown, the bar's line names them ("Done for d1. Left as they were: d2. May have changed, so check them before acting again: d3.") in place of the act's `done`, `to` and `close`, and offers no Retry: anything further is a new act over the members it names |

The bar is one row at the body's column and start (the reading width, the body's width where the body holds wide content). At its start it reads "N of M chosen" with the numbers formatted ("48,210 of 48,210 chosen"), a select-all act while the ticked are fewer than `of`, and a clear icon while any are ticked. At its end the `primary` act stands (a lone act stands as it is), and the others are in a more menu before it, keeping their keys, so an act pending or failed in the menu is the same act. It draws nothing, nor does the foot, while no row is ticked or the table has no row to tick.

## Toasts

`toast(sentence, { tone, act })` queues a toast for what no act started. `tone` is how the thing it reports ended (`node_modules/@slotform/ui-core/guide/tone.md`). `act` is an `Act` or a `LinkAct` it offers (a route, a retry), never an undo. Only a page inside the `Shell` can call `toast()` or `confirm()`, since the `Shell` draws both.

A toast stands over the foot of the container, above whatever docks there: a `Pane`'s `foot` or open docked `sheet`, and an open raised `Sheet`, so it never covers a foot, a sheet's sentence or an act. Where nothing docks it stands over the page's end for its few seconds, and the `Pane`'s body takes its reach under the last line, so scrolling to the end brings that line clear of it. It swipes away and takes no press outside its own box.
