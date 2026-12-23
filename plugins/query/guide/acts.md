# Acts and saves

An act sends a typed mutation, and the host that draws the act holds the attempt and draws its
outcome (`node_modules/@slotform/ui-core/guide/acts.md#a-sent-act-knows-its-outcome`). This page is
the query side: the send, the refusal's sentence, and a value that saves as it changes.

```tsx
const add = {
  label: "Add",
  send: sent(api.projects.create.mutation(), { name }),
};
```

An `onAct` that calls `useMutation`'s send (`onAct: () => create({ name })`) is a callback: its
rejection reads as an outcome too, but it is never retried, and under a `confirm` it throws.

- Every call is one submission under an id of its own. The mutation cache keeps the operation, its
  scope, the records it names and that id, never the input, and forgets them as it settles.
- The caller's writes leave one at a time, in order; `useMutation(mutation, { urgent: true })` and an
  act's `urgent` go at once. A write whose caller changed while it waited never leaves, and one in
  flight answers `CallerGone`, which nothing draws.
- While one is `unknown`, the caller's waiting writes that may write the same record are held: their
  operations' `writes` share an entity, in one scope, and no record both name (`records`) tells them
  apart, so a write that names no record depends on every write to its entities. What depends on a held
  write is held with it; the others, and `urgent` ones, leave. A held write leaves once the
  submission's `status` answers anything but `unknown`, or a read of what the uncertain write wrote,
  asked after it, lands. Slotform asks both as a write becomes held and as the connection returns, and
  never sends the uncertain one again. Discard, or another caller, drops the held one unsent.

- Return the send's promise and `.catch` nothing. An error alone cannot establish that the callback is safe to repeat.
- The sentence is `refusal(error)` from `@slotform/query/acts`, else the generic one: the refusal's own message, capitalised and stopped, or its first issue's; anything else is `undefined`.
- An input the procedure's zod schema refused keeps the schema's sentences. `refusal` is the first
  issue's message (`z.string().min(1, "Enter a name")` reads "Enter a name."), and
  `issues(error)` from the same module is
  every issue as `{ path, message }` in the schema's order (`path` is `["address", "city"]` for a
  nested field, empty for the input as a whole), none for any other error, so a form says each
  on its field: `error={issues(error).find((i) => i.path[0] === "name")?.message}`.
- A mutation rejects with `Unreached` before any fetch while the browser is offline or a cached
  read's `meta.reach` says the server is out of reach (`ws.connection` from
  `@slotform/node/client`).
- The send resolves once the active queries its declared `writes` meet have refetched, so an
  act's `done` and its sheet's close land on the screen the act changed. A stream read it meets
  restarts without holding the act. A send that may have applied rejects at once, those reads
  refetching behind it.

## A send in progress

`useMutation(mutation, how)` is the send and `sent`, the latest send as a read: idle before it,
waiting while it is in flight, failed with its refusal, and its result once it answered. Draw it as
any read (`<QrCode value={mint.sent.select((m) => m.url)} />`, a Sheet's `read`), or observe it with
`useQuery(send.sent)` (`status === "waiting"` while it is in flight, `data` its result). It never sends: a failed
one is sent again by the act that sent it.

- `how.key` follows the sends made under one key: a send under another key leaves `sent` idle, so a
  view over one record or one attempt never draws another's send.

A code minted as a sheet opens is the act's own send, its sheet drawn over it:

```tsx
const add = {
  label: "Add a device",
  send: sent(api.devices.mint.mutation(), undefined),
  sheet: (minted) => <DeviceSheet minted={minted} />,
};
```

In dev, `QueryProvider` checks the two ways an act goes unseen with `console.error`: a mutation an
`onAct` started that returned no promise (the act would read as done at once), and a mutation that
failed with nothing drawing it within a tick.

A host of your own holds its acts with `useAct(where)` and `useActs(acting, acts)`, the acts by their
keys: `acting.press(key)` runs one, `pending` is its key and `line` and `recover` what it ended on.

## A value that saves as it changes

`useDraft(datum, failed)` (`@slotform/ui-core/react/acts`, [reads](./reads.md)) saves through `change(next, save)`, a `save` that
returns a promise:

```tsx
const draft = useDraft(notify, (error) =>
  toast(refusal(error) ?? "Not saved.", {
    tone: "failed",
  }),
);
<input type="checkbox" checked={draft.value} disabled={draft.painted}
  onChange={(e) => draft.change(e.target.checked, () => save({ notify: e.target.checked }))} />
```

While a save pends the draft holds `next`, and each change is its own intent over the ones before.
The draft shows the newest intent still standing. A save that resolves stands until its datum's
read is reconciled with it (the refetch the write started answered), then it and every older
intent give way to the datum; when that refetch fails the write still stands, so the intent waits
for the read's next answer rather than showing the stale value. A save that rejects removes its own
intent alone, so a newer edit stays drawn, and `failed` hears the error only when no change came
after it. `change` returns the save's promise (never rejecting, since `failed` draws the
rejection), so an act that saves again holds the attempt. The web controls handle all of
this: hand one the promise from `onChange`, or from `onCommit` for an `Input` or
`Slider`. A form field hosts its control's save: the field holds the draft and a refusal draws in
the field's own line. A control standing alone holds its own draft and a rejection is a toast. Two saves reach the server in the order they were made.

**Check:** `pnpm check` passes, and under `pnpm dev` a refused act shows its sentence without replaying the callback.
