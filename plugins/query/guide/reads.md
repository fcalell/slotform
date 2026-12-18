# Reads

`api.x.y.query(input)` is a `Query`: the operation's answer under that input (`skipToken` leaves it
idle), typed from its result, its paging taken from the declaration. For a query of your own,
`read(options, { missing, kind })` from `@slotform/query/read` makes one: `missing` tells the error
that reads as not found (default `isMissing`) and `kind` is `"query"`, `"pages"` or `"stream"`
([pages and streams](./pages-and-streams.md)). A query is its own selection; `query.at(fn)` selects
from it, and `combine([a, b], fn)` (`@slotform/ui-core/read`) selects from several. Which region holds a read and draws its failure is
`node_modules/@slotform/ui-core/guide/frames.md`.

```tsx
const deploy = api.deploys.get.query({ id });
const title = deploy.at((d) => d.commit);
const summary = combine([deploy, api.usage.query()], (d, u) => `${d.commit}: ${u.used}`);
<Section read={deploy} title="Steps">
  <List items={deploy.at((d) => d.steps)} row={{ key: (s) => s.id, title: (s) => s.label }} />
</Section>
```

## Selectors run over a stand-in

A selector runs over a stand-in while its reads wait, are idle or have failed with no data, so
write it plainly (`d.steps.length`, `d.name`); one that throws there paints its slot, silently, and
one that throws over real data is yours. Every key of the stand-in is the stand-in, so a walk that
follows a key while there is one (`while (n.parent) n = n.parent`) has no end over it: a run is
given 10,000 reads and throws past that, which paints the slot. Bound a walk by the data (a visited
set, a depth), or stop it on `isStandIn(n)` (`@slotform/ui-core/read`), which also finds the list
sample a waiting row is shaped from.

A component takes a `Datum<T>`, a constant or a selection, and draws a selection it cannot answer
yet as its painted shape, and only while the read waits: a leaf whose read ended draws nothing, and
the frame that holds the read says why. Your own code never sees the stand-in:

- `useQuery(selection)` (`@slotform/query/tanstack-query`) is its state: `data` only when every
  query under it answered, `status`, `error` and `refreshing` ([calling the API](../../api/guide/client.md)).
- `useDraft(datum, failed)` is a field's value: it follows its selection until the viewer edits it,
  then holds the edit; a selection over another read drops the edit. A constant passes through
  unchanged. `ended` is `"failed"` or `"missing"` while the value's own read has ended: a control
  stands with no value and refuses its changes. Saving a change is on [acts and saves](./acts.md).
- A component of your own builds on `useSelections` (a leaf's subscription) and
  `useFrameRead(read, derive)` (a frame's, with a module-level `derive`), both from
  `@slotform/ui-core/react/read`, and on `lift(value, keys)` for a constant whose props hold
  selections.

## What a frame draws

A frame draws more than the first wait of its read, all of it from the frame's `read`, so write
nothing for it: a spinner after the heading while the data stays and a refetch runs (`busy`),
"Couldn't refresh." with Retry when a refetch failed (`stale`), and "Waiting for a connection." when
the read is paused offline. A read the app has not asked for yet (`enabled: false`, `skipToken`)
paints still, as a paused one does.

A row (`Row`, a `Stats` meter) takes no `read`: given a read no frame above holds, it draws its own
failed shape (label kept, "This didn't load.", a retry icon), and given one a frame above holds,
nothing of its own. In dev a read that fails with no data while a leaf draws it and no frame holds
it raises `console.error`: give its Pane, Section, Sheet or Form `read`. A read you hold with your
own `useQuery` is not checked.

An answer is written the moment it lands: the paint fades in only after `--wait-delay`, so a quick
first answer never shows it, and no answer, preload or live snapshot waits on the paint.

**Check:** `pnpm check` passes, and the screen paints, then shows its data under `pnpm dev`.
