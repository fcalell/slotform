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
rejection reads as an outcome too, but it is never retried.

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
  restarts without holding the act.

## A send in progress

`useMutation(mutation, how)` is the send and `sent`, the latest send as a read: idle before it,
waiting while it is in flight, failed with its refusal, and its result once it answered. Draw it as
any read (`<QrCode value={mint.sent.select((m) => m.url)} />`, a Sheet's `read`), or observe it with
`useQuery(send.sent)` (`status === "waiting"` while it is in flight, `data` its result). A frame's
Try again sends the latest input again.

- `how.key` follows the sends made under one key: a send under another key leaves `sent` idle, so a
  view over one record or one attempt never draws another's send.
- `how.once` sends a mutation that takes no input once for each `key` the hook renders with (a
  code minted as a sheet opens), and `sent` waits from the first render with that key. With no
  `key` it sends nothing. A caller change drops the send, and the hook sends again for the new caller.

```tsx
const mint = useMutation(api.devices.mint.mutation(), { key: attempt, once: true }).sent;
<QrCode value={mint.select((m) => m.url)} label="A code that adds a device" />
```

In dev, `QueryProvider` checks the two ways an act goes unseen with `console.error`: a mutation an
`onAct` started that returned no promise (the act would read as done at once), and a mutation that
failed with nothing drawing it within a tick.

A host or control of your own holds an attempt with `useAttempt<K>()` (`@slotform/ui-core/react/acts`): `attempt(key, onAct)` calls `onAct`, and
`pending` (the key) and `failure` (`{ key, error }`, kept until the next attempt) follow its
promise, the newest attempt counting alone.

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
the field's own line. A control standing alone holds its own draft and a rejection is a toast. Two saves in flight can reach the server out of order; a mutation that cares gives
itself a `scope`.

**Check:** `pnpm check` passes, and under `pnpm dev` a refused act shows its sentence without replaying the callback.
