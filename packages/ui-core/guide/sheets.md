# Sheets an act opens

A task an act starts in a sheet is the act's `sheet`, a component the press opens; a row's press opens one the same way, and no screen holds an open flag. The `sheet` field is each
platform's `Act` from its `lib/act`, beside the wiring `@slotform/ui-core/descriptors` gives every act
([acts](./acts.md)). A form inside the sheet is [forms](./forms.md#a-form-in-a-sheet-or-a-gate).

## An act opens a sheet

`sheet: <InviteSheet organizationId={id} />` is an element of a component that renders the
platform's `ActSheet` (a `Sheet`'s props but `open` and `onClose`), opened by the press in place of
running `onAct`. The two are exclusive and the types forbid both: an act that opens a sheet has no
`onAct`.

```tsx
function InviteSheet(props: { organizationId: string }) {
  const organization = api.organizations.get.query({ id: props.organizationId });
  return (
    <ActSheet
      title="Invite members"
      read={organization}
      form={{ act: api.members.invite.mutation(), given: { organizationId: props.organizationId }, fields: { email: { label: "Email" } } }}
    />
  );
}
```

The act passes ids, nothing else. The sheet is a component: its state lives inside it (its form's
draft, its own `useState`) and it calls the reads it shows, so what changes while it is open reaches
it as it would any screen. The press opens it in the root container's sheet outlet. A sheet that
opens from an act holds no `useState(false)` flag in the screen. It takes nothing from where its act
stands (a heading level, a Pane, a disabled field), and the act's host closing or leaving (a menu, a
row) leaves it open; while it leaves it stays mounted, its state kept.

A sheet is one task whether it is docked or modal: crossing from one to the other keeps its edits,
its confirmation, its pending work and its failure. A held sheet given another record under edits asks
as a form does ([forms](./forms.md#the-record-a-form-edits)); one with no `form` names its `subject`.

## A sheet closes

A sheet closes when:

- it is dismissed (Escape, a press outside, the close act, Cancel);
- its `submit` act or its `form` resolves; the `submit` takes the same `confirm`, `done` and `to`;
- an act inside it with `close: true` resolves, an act that ends the task without being its submit
  (`{ label: "Clear value", onAct: () => clear({ id }), close: true }`);
- the location changes (an act's `to`, a link, back): every sheet drawn over the location left
  closes, so an act inside a sheet that goes elsewhere ("Open incident", `to` the new record) leaves
  no sheet over the page it opens. A sheet opened once the new location is drawn stays open: a
  form's `onDone` that awaits the navigation and then calls `openSheet(<NextSheet />)` leads the
  viewer on to the next sheet over the new page. A sheet opened before the navigation lands is drawn
  over the location left, and closes with it.

`ActSheet` reads the procedure off its form's `act`, so `onDone` hears that procedure's typed output
and the fields are checked against its input. It draws only as a sheet an act opened; anywhere else
it throws. A `Pane`'s and a `Thread`'s docked `sheet` are props their holder draws live, typed by
their own form's procedure.

## A sheet a row opens

A press that is not an act (a row's `onOpen`) opens its sheet through the same outlet:
`openSheet(<RecordSheet id={row.id} />)` from `@slotform/ui-core/sheets`. Every sheet is a component
the outlet draws; none is addressed by the route or held by an open flag.
