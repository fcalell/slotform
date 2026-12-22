# Pane

One column of a place, of two kinds, one of each at most: the place's own, titled by the place's name, and a record's after it, titled by the record's name (`node_modules/@slotform/ui-core/guide/places.md#two-kinds-of-pane`). This page is what a `Pane` takes, its record's head, its body and its foot; its bar is [pane-bar](./pane-bar.md), and the `Panes` that hold it are [shell](./shell.md#panes).

| Prop | Is |
| --- | --- |
| `title` | the record's name, a short phrase or a selection of its read, drawn in the bar of a record's Pane; the place's Pane takes none, the place's name titles it |
| `record` | `{ title, facts, description, image }`, the record's head, given with `title` |
| `description` | on the place's Pane: what the place holds, a sentence or a selection of one, drawn at the top of the body in the meta ink at the reading measure; a record's Pane takes none, its `record.description` says it |
| `expand` | on a record's Pane: its bar leads the acts with Expand, which folds the place's Pane away so the record takes the Panes, and Collapse, which brings it back; for a record that wants the width (a Canvas) |
| `noun` | the record's kind ("project"), for "Couldn't find this project." and the failed bar's name |
| `missing` | the sentence in place of the one `noun` words, when the read answers not found |
| `acts` | icon acts (`IconAct`, `IconLinkAct`) in the bar, the one used most first; a `primary` one stands with its label where the bar has room, the others at their icons ([pane-bar](./pane-bar.md)) |
| `more` | the acts past them, in the bar's menu |
| `context` | a `Picker`'s props but `fit`, for a page read in a context the viewer picks (Live, a change set, a version), drawn as a pill after the title |
| `state` | the context's tone, a dot before the pick's label: `active` for Live, `attention` for a draft, `idle` for a version |
| `float` | the place's one act that floats over the bottom end of the body, a link with an icon and a label, drawn only where the Pane stands alone below `tablet`: the way to what stands beside it on a wider screen |
| `foot` | what docks under the body, the body scrolling under it |
| `sheet` | a task that docks in the foot's place while it is `open`; over a `fill` body, an inspector ([below](#an-inspector)) |
| `read` | the frame's read (`node_modules/@slotform/ui-core/guide/frames.md`) |
| `empty` | what the page says when the `read` is empty, in place of the body; given only with `read` |
| `fill` | the body's one child is a filler, a `Thread` or a `Canvas`, that takes the free height |
| `children` | the Pane's sections, a sections gap apart |

```tsx
<Pane title={deploy.select((d) => d.commit)} record={head} noun="deploy">…</Pane>
```

## The record's head

The bar holds the record's name, so the head draws none. The body opens with `facts`, a `RecordFact` list (`node_modules/@slotform/ui-core/guide/facts.md#a-record-heads-facts`); the `description` stands as plain text under them, and the `image` (`{ src, alt }`: a person's photo, a product shot) is a square tile beside all of it at the top, painted while its `src` is a read, an `ImageOff` glyph where it failed or the address is empty. A record that says more than its name gives the head a `title` of its own, a heading whole and wrapping over the facts.

`facts` is an array of selections, one `RecordFact` per element (`Datum<RecordFact>[]`), never a selection of the whole list:

```tsx
const project = api.projects.get.query({ id });

<Pane
  title={project.select((p) => p.name)}
  noun="project"
  record={{
    facts: [
      project.select((p) => p.stage),
      project.select((p) => ({ count: p.members, label: "members" })),
    ],
    description: project.select((p) => p.summary),
  }}
>
  …
</Pane>
```

## The body

The body is a two-column grid: every `Section` and `Form` in it passes the columns down to its rows, so the labelled rows of one Pane share one label column, as wide as the widest label up to one short measure, past which a long label wraps at its words inside the column. The value column keeps a short measure at least, so a pick keeps its words; a labelled value with a description beside a pick or a switch keeps the description at the short measure, and stands the control under it at the line's end where both do not fit. A definition row, and a field that saves itself, stand label over value in a Pane narrower than `definitionsOneRow` (two short measures, the stack gap and the page inset: about 340 to 360 px at the default size), and label beside value from that width; the Pane's width decides, never the pointer. With `fill` the body is a flex column that gives the filler the free height, and its Sections keep their own label columns.

A form's field stands label over control at any width, and a `Form` is never wider than a sheet, so its answers and its submit stay together on a wide page.

Width follows content: a `Table`, a line `Diff`, a code block, a `Canvas`, a `BarChart` and a `Gallery` mark themselves `data-wide` and span the body, while definition rows, forms and prose keep the reading width. A place's Pane standing alone, with no record's Pane beside it, lifts the reading width: its `Section`s, `Toolbar` and everything else in its body span the body, and only `Prose` and its `description`, which mark themselves `data-measure`, keep the reading width. A record's Pane keeps the reading width alone or not. Widths are `node_modules/@slotform/ui-core/guide/face-panes.md#widths`.

Where a record's Pane stands alone below `tablet`, the place's Pane is hidden, not unmounted, so its filters, search and draft stand as they were. When it is shown again (Back, or a widening), the row the record was opened from, by its record id, stands at the offset it was opened from and takes focus if focus left with the record.

## The place's intro

A place's Pane given `description` opens its body with it, a sentence under the bar in the body size and the meta ink, before its first Section, standing over the empty shape too; while its read waits it paints a sentence's line, and an empty or ended one draws nothing.

A Pane with no `empty` leaves its empty read to its Sections, which draw their own. A record that is not there is `node_modules/@slotform/ui-core/guide/frames.md#a-record-that-is-not-there`; on the web its missing shape is an empty's one form, the sentence in the meta ink over the way back as an outlined button, both centred. The page for an unknown address is a record's Pane titled "Not found"; under a record's Pane it is that Pane's body, the missing sentence.

## The foot

The route gives the foot, so the Pane decides it from its props and nothing in its body hands anything up. A `Table`'s chosen bar is an `ActionBar` with `chosen` ([acts](./acts.md#the-chosen-bar)). A `Thread` that fills its Pane stands its composer at the foot itself; one standing among a Pane's sections keeps its composer under its log. Where the field should stay in reach however long the list, the route gives the Pane the composer as its `foot` (`<Composer {...composer} />`) and the docked sheet as its `sheet`, and the `Thread` neither, at every width: one placement, never a device branch, so the draft and focus carry through a resize.

```tsx
<Pane title="Now" foot={<Composer {...composer} />} sheet={question}>
  <Section title="Ask"><Thread items={lines} message={message} /></Section>
</Pane>
```

A docked `sheet` takes the foot over while it is open.

## An inspector

Over a `fill` body (a `Canvas`, a workspace) the `sheet` is an inspector of what the workspace selects. Where the Pane is at least `desktop` wide it docks at the end beside the workspace, at most half the Pane, and the workspace stays interactive; narrower, it is the modal `Sheet`. The route gives it once: the Pane holds its form, its touched state, its pending act and the field the viewer is in above both presentations, so crossing the floor in either direction keeps the edit, the caret and the run, and Close, Escape, a swipe and leaving the page ask before an edit is discarded in both. Its parts (`children`) draw in one presentation at a time, so a part's own state starts again on a crossing: an inspector edited through its parts rather than a `form` holds that draft in the route, beside `open`, and the sheet keeps the field and caret over its parts as over its form. While the inspector is docked, the workspace can select something else under an edit. The route asks first: `useDiscard(edited)`, from `@slotform/react-ui/components/sheet`, answers a function that takes the change of subject and runs it at once, or on Discard while the draft stands edited. A subject the address holds needs no `useDiscard`: choosing another is a leave, which the sheet asks about itself.
