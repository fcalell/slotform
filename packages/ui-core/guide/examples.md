# Worked examples

One worked example per pattern a screen can take. The pattern is the screen's one layout
decision (step 2 of [the screen recipe](./screen.md)). Each example is drawn from the roster alone,
and it names the controls the roster owns, the parts the app owns, and the conditions a review
checks. It is the local anchor: nothing outside the project is opened, and no installed page is
edited. A screen that fits no pattern takes the nearest one and names what differs.

A condition below that fails focus, contrast, legibility, overflow or the [floors](./voice.md#floors)
is a defect, fixed before the screen is done (or reported as in
`node_modules/@slotform/cli/guide/shortfall.md` when the roster causes it). Which of two passing
screens looks better is the owner's call, and no check replaces it.

Every example is reviewed at 320 and 1920, in light and dark, by keyboard and by touch, with the
same open interaction carried across a width change (`slotform screens drive`,
`node_modules/@slotform/screens/guide/shots.md`). It is never a fresh run per width.

Two snippets below assume the auth plugin's organizations: the list's operation and the form's
`given` carry an `organizationId`, the scope `organization` from `@slotform/auth/scope` adds to
an operation's input. An app without auth organizations leaves the scope off the operation and
drops `given`.

## List: rows in bands, with counts and pills

**Roster:** `Pane`, `Section` with `items` and `groups`, a row's facts as badges, `empty`.
**The roster owns:** the row's height, its badges and their cut, the band's count, the fold, the
empty sentence's place, Tab order and the focus ring.
**The app owns:** what each row carries, which band it stands in, the empty sentence and its act.

`projects` is `api.projects.list.query()`, an operation without a scope, or
`api.projects.list.query({ organizationId })` when the operation declares `scope: organization`.

```tsx
<Section
  title="Active"
  items={projects.select((rows) =>
    rows.map((p) => ({ key: p.id, title: p.name, group: p.stage, href: `/projects/${p.id}` })),
  )}
  groups={[{ key: "live", label: "Live" }, { key: "draft", label: "Draft" }]}
  empty={{ sentence: "No project yet.", act: { label: "New project", onAct: create } }}
/>
```

**Review:** the filter and the stage stay when controls collapse. Opening a row, selecting it and
moving it are distinct. A count that is unchanged cannot hide a changed membership. A sticky act
never covers the last row or the focused control. Empty, one row and a long unbroken title each
read without sideways scrolling.

## Record: name, facts, description, sub-list, activity

**Roster:** `Pane` with its bar, the record's head and facts ([record](./face-record.md#record),
[badges](./face-badges.md#badges)), `Section`s under hairlines.
**The roster owns:** the bar's trail, the head's sizes, which fact is an outlined control, the
label column's width, and the label over the value on touch.
**The app owns:** the name, the facts and their order, the description, and which sections follow.

`facts` is an array of selections, one `RecordFact` each (a selection of the whole list does not
type-check):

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
  <Section title="Activity" items={activity} />
</Pane>
```

**Review:** the trail and the name stay whole or are cut with their full text reachable. A fact
that acts is the one outlined control, and an inert fact never looks pressable. A machine name is
copyable. The affected identity stays visible through confirmation and refusal.

## Settings: a titled column of grouped rows

**Roster:** `Pane`, `Section`s of rows with switches and picks, or a `Form` with
`commit="field"` (`node_modules/@slotform/ui-core/guide/forms.md#a-settings-page-commits-by-field`).
**The roster owns:** each control's look and hit target, the commit per field, the toast and the
refusal line.
**The app owns:** the groups, the labels and which procedure each field sends.

**Review:** editing one setting never submits its neighbor. A saved secret never appears in a
placeholder, an announcement or an error. A refused field keeps what was typed and says why.

## Form: one task, one primary act

**Roster:** `Form` (`node_modules/@slotform/react-ui/guide/forms.md`), in a page, a `Sheet` or a
`Gate`.
**The roster owns:** each field's control from the procedure's schema, the issue line, the bar,
the pending submit and the server's refusal.
**The app owns:** the labels, `given`, the submit's words and where `onDone` goes.

```tsx
<Form
  act={api.requests.submit.mutation()}
  given={{ organizationId: organization.id }} // only where the operation has `scope: organization`
  fields={{ title: { label: "What should change?" }, why: { label: "Why?", control: "prose" } }}
  submit={{ label: "Submit" }}
  onDone={(request) => navigate(`${base}/requests/${request.id}`)}
/>
```

**Review:** one primary next step. A width change with a field edited keeps the text, the caret's
field and the open layer (a sheet becomes a dialog and back without remounting). A submission in
progress is never offered again, and a success over stale data does not invite a second send.

## Static page: content and navigation, no reads

**Roster:** `Pane`, `Section` with constant `items`, `Prose`, links.
**The roster owns:** the measure, the type sizes, the links' focus and the rows.
**The app owns:** the words and the routes.

**Review:** no account, query provider or fake remote data. Real anchors work, and every choice is
reachable without the shell. The workbench draws it in the data state alone.
