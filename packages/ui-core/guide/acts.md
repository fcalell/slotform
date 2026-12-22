# Acts

An act is data: its command is a typed mutation it sends (`send`) or a callback for a local effect
(`onAct`, returning the promise of the work), and what happens around the work
(asking first, a toast, a route, a sheet) is fields of the act, which every host that draws it runs
in one order. `Act` is `@slotform/ui-core/descriptors`, and each platform's `Act` from its `lib/act`
adds `sheet`. A route act is a link: [links](./links.md).

## An act holds its attempt

Every act's `onAct` returns the promise of the work it starts: `onAct: () => save.mutateAsync(v)`,
never `mutate()`. The act renderer holds the attempt, so the app passes no `loading` and reads no
`isPending`:

- the act is inert at the press, draws its pending look only after `tuned.actDelay` (300 ms; the
  delay is no option), and is ready the moment its promise settles;
- a host takes over its acts' attempt: a form's or sheet's bar pends one act and the rest stand
  inert;
- a rejection is drawn by the host, in its line (a bar's line, a `Sheet`'s, a standing `Button`'s
  under itself) and otherwise in a failed toast. A callback is not safe to replay just because its error looks transient. The sentence is `refusal(error)` from `@slotform/query/acts`,
  else "That didn't go through." (`words.actFailed`). `.catch` nothing: a handler that catches a
  rejection to toast it draws it twice;
- an act pressed with no connection is refused at the press: it rejects with `Unreached`, nothing is
  sent and nothing queues for later, and the host draws "That didn't go through." where its failure
  goes, with no Retry; the connection's reason is the offline banner's, said once.

## A sent act knows its outcome

`send: sent(api.keys.revoke.mutation(), { id })` (`sent` from `@slotform/ui-core/form`) names the
mutation and its input instead of a callback. The host sends it through the query binding, one
submission for the same input until it is known not to have applied, and draws what the outcome
proves:

| Outcome | The line says | Retry |
| --- | --- | --- |
| `refused` | the server's sentence (`refusal(error)`) | only a `limited` refusal |
| `decision` | "This needs a decision before it can go ahead." (`words.actDecision`) | never |
| `applied` | "Done, but the result couldn't be shown. Refresh to see it." (`words.actApplied`) | never |
| `unknown`, or a reply that was lost | "This may have gone through. Check before trying again." (`words.actUnknown`) | only a mutation that declares `repeatable` |
| `failed` | "That didn't go through." | yes, unless it never left (`Unreached`) |

An `onAct` callback that sends an operation's mutation, a switch, a picker or an edit reads its
outcome in the same words, with no Retry.

Retry ends the line (or the failed toast) and attempts the same act again, asking its
`confirm` again, and only while the act stands as it failed: the same label, mutation, input,
confirmation and route, and not blocked. Any change withdraws it. An `onAct` callback's rejection is
never retried. Without the query binding a `send` rejects at the press; an `onAct` runs as is.

## The wiring is data

An `Act` carries, beside its `label` and `onAct`:

- `confirm: { title, sentence }` is asked first, as a decision over the page whose act wears the
  act's own `label` and `destructive`; declined, nothing runs. The decision belongs to the act that
  asked: once that act leaves, is blocked or changes its terms (its label, mutation, input,
  confirmation, `subject` or route) the decision is withdrawn and nothing runs, and a taken decision runs the
  act as it stands then. Where no presenter is mounted (the `Shell` draws one) the act runs nothing and
  its host says "This needs a confirmation that can't be shown here, so nothing was done." The app
  calls no `confirm()` or `ask()` for an act it draws (`confirm()` stays for a decision no act starts).
- `done: "Saved"` is a sentence toasted once `onAct` resolves; a rejection toasts the error's
  sentence as a failed toast, as it does without it. `toast()` is for what no act started.
- `to: route` is gone to once `onAct` resolves and `done` is toasted, through the router a `LinkAct`
  goes through: `async () => { await remove.mutateAsync({ id }); navigate("/deploys"); }` is
  `{ onAct: () => remove.mutateAsync({ id }), to: "/deploys" }`.
- `close: true` closes the sheet the act stands in once `onAct` resolves, after `done` and before
  `to`: an act inside a sheet that ends its task without being its submit. Outside a sheet it does
  nothing; the type cannot tell where the act stands.
- `sheet` opens a `Sheet` with the press in place of running `onAct`: [sheets](./sheets.md).

| `Act` field | Is |
| --- | --- |
| `label` | the act's visible text, a short phrase that truncates; the accessible name where only the `icon` draws |
| `send` | `sent(mutation, input)`: the mutation it sends, in place of `onAct` |
| `onAct` | a local effect, returning its promise |
| `icon` | an `IconName` drawn with the label, or alone in an icon-only region |
| `blocked` | why the act cannot run, a sentence: it stands inert and its host draws the reason |
| `primary` | `true`: the decision's principal act, filled; at most one in a bar, none among equal choices; emphasis never follows order |
| `destructive` | it removes or ends something: the danger fill where it is `primary`, the hairline in danger ink otherwise, and its `confirm` wears the same; its `confirm` makes the safe way out the filled act |
| `quiet` | words in the meta ink with no hairline (a resend) |
| `confirm` | a `Decision`, asked first |
| `subject` | what a callback act applies to beyond its words (a move's destination); its confirmation is bound to it as a sent act's is to its input, and a chosen bar adds its `members` |
| `done` | the sentence toasted once `onAct` resolves |
| `to` | the route gone to after `done` |
| `close` | `true`: the sheet the act stands in closes after `done`, before `to` |
| `sheet` | each platform's: a `Sheet`'s props but `open` and `onClose`, opened in place of `onAct` |

In a collection (a bar, a menu) each act carries a `key`, stable across renders: its pending look, its
confirmation, its failure and its Retry stay with the key when the acts reorder or fold into a more
menu. A form's submit is keyed `submit` and a sheet's Cancel `cancel`.

| `Decision` field | Is |
| --- | --- |
| `title` | the decision's heading, a short phrase |
| `sentence` | what it asks, a sentence |
| `cancel` | the way out's words ("Keep editing"), the `cancel` word unless given |
| `confirmName` | `{ value, label, blocked }`: the name the viewer types before the act enables (a name the act removes), the field's label, and the act's reason until the two match |

## One order

The order is fixed: confirm, run, toast, close, go. Every host that draws an act (a `Button`, a form's or
sheet's bar, a `Section`'s head, band, rows and empty shape, a `Pane`'s bar, a `Banner`, a `Toast`, a
menu, an `Input`'s or `Picker`'s act, a `Sheet`'s submit) runs it, so the sequence is the same
wherever the act stands. An act that needs another order (a toast before a confirm, two sheets) has
no form: file the shortfall (`node_modules/@slotform/cli/guide/shortfall.md`), hand-wire nothing. A new press after failure asks for confirmation again.
