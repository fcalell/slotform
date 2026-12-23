# Pages and streams

Three reads beyond the plain one ([reads](./reads.md)): a paginated list, a window over a total,
and a stream; a route warms them with [preload](./preload.md).

## Paginated procedures

A procedure declared `paginated: true` answers `{ data, nextCursor }` and takes `cursor` and
`limit`. Its `query(input)` (the input without `cursor`) is a query of `kind: "pages"`, since the
declaration says it pages, whose value is the flat `data` of every page loaded, so it is held and drawn like
any read:

```tsx
const deploys = api.deploys.list.query({ limit: 5 });
<Pane read={deploys} title="Deploys">
  <List items={deploys} row={{ key: (d) => d.id, title: (d) => d.commit }} />
</Pane>
```

The collection (`List`, `Group`, `Table`) draws the rest: a "Show more" row while a next page
remains, the next page painted while it loads, and "Couldn't load more." with Retry when it
failed. The viewer presses it below `VIRTUAL_FROM` rows; a collection that windows (a `Table` or
`Section` past that many rows; on the phone, only one that is its Pane's only child) loads the next page as the end of the loaded rows nears, so nothing
asks for it. The frame is not busy for a next page, draws no count while more remain, and an empty
first page that has more fetches the next. A next page refused as `stale` (the row it continues after left the
list) reads the list again from its first page.

`useNextPage(read)` from `@slotform/ui-core/react/read` is what that row builds on (`{ next, fetching, failed, fetch }`, `fetch` returning
its promise); reach for it only for a control of your own, since it never fetches by mounting. A
hand-written `read` with `kind: "pages"` must be an infinite query (`infiniteOptions`) over the
same envelope.

## Window procedures

A list of tens of thousands of rows is `paginated: "window"`: the input gains `offset` and `limit`
(no cursor), the handler answers `{ data, total, offset }`, and `total` is every row the filter
matches. Its `query(input)` (the input without `offset`) is a query of `kind: "window"` whose value is the rows loaded so far; give it to a `Table`:

```tsx
const requests = api.requests.list.query({ q });
<Table columns={COLUMNS} items={requests} row={{ id: (r) => r.id }} />
```

Under a scroller the `Table` is as long as `total`, mounts the rows in view and fetches the pages
the viewport and its overscan cover wherever the scrollbar lands (page-aligned, each page once),
draws a row not loaded yet as its painted shape, and keeps the pages it scrolled past in a bounded
cache. A collection that lists the window from its start ("Show more") keeps every page it has
shown, whatever the scroller evicts. A refresh reloads the first page, then the pages shown from the start
and the pages last in view, two at a time, each tied to that answer: a page that lands after its answer was
replaced is dropped, and a page whose total, offset or rows disagree with the pages
loaded restarts the read. A page that failed is asked again by Retry, or once the viewer has scrolled
away from it and back, never on every scroll. A changed input is a new key: the previous rows stay drawn until the new query's first
page lands, except for a query whose lifetime is `observed`, which draws its wait instead. A procedure that declares `sort: [...columns]` takes `sort?: { column, direction }` in its input and
the `Table`'s header sort goes into the read's input, so the server orders the whole query; a
column the procedure does not name does not sort. The head tick of a `Table` with `choose` picks
every row the server says the act may reach, through the query named in `choose.all`
(`node_modules/@slotform/react-ui/guide/table.md#choosing-rows`).
`useWindow(read)` (`@slotform/ui-core/react/read`) is what the `Table` builds on; reach for it only for a collection of your own.

### Numbered pages

`<Table items={api.x.list.query(input)} navigation="pages" />` walks a window read by numbered pages
instead of scrolling: the URL's `page` and `size` choose the page (`size` defaults to the
read's own page), the table loads the window pages that cover it, and a pager under the rows
links each page, so a page is an address to share. A page past the last shows the last.

## Streams

A read that stays fetching while it writes is `kind: "stream"`: fetching with data is writing,
not busy. An operation declared `stream: true` (`node_modules/@slotform/api/guide/operations.md#streams`)
is one through `api`: `api.x.y.query(input, { onDone })` is a `StreamRead` of its latest chunks (10,000,
or 4 MiB, the oldest dropped first),
keyed by its input and scope like any query, opened when a view observes it and never preloaded. Chunks that arrive together
are drawn together, at most every 50 ms.
Fold the chunks with `.select()` and hand that to a `Thread`'s `reply`:

```tsx
const answer = api.assistant.answer.query({ id }, { onDone: () => refresh(history) });
<Thread
  items={history}
  reply={answer.select((words) => ({ id, author: "other", body: words.join(""), at }))}
  message={{ key: (t) => t.id, author: (t) => t.author, body: (t) => t.body }}
/>
```

Every stream read has `stop()`: it ends the run in flight, whose query lands with the data so
far, and resolves with that data (`undefined` with no run in flight), so a composer's stop keeps
the partial turn with `const partial = await answer.stop()`. `onDone` never runs after `stop`.
A stream that ends on a refusal or failure fails the read with that outcome; a refusal before the
first chunk (no access, invalid input) fails it before any chunk is drawn.

A stream that breaks off, or misses a chunk, is taken up again by the read, each chunk drawn once: an
operation declared `stream: "resumable"` continues after the last chunk read; any other, or a run the
server no longer holds, is read again from its start, the chunks drawn so far standing until the new
ones land. Tries that bring no new chunk are few and spaced, and wait for the network; then the read
fails with what it has.

A stream from no operation (a local generator) is `streamRead` (`@slotform/query/read`), which
folds the chunks that arrived into the read's value from `initialValue` through
`reducer(value, chunks)`, which bounds what it keeps. Its `stream(signal, again)` calls `again`
before it starts over, which drops what was folded.

A WebSocket channel is a stream read too: `channelRead` in `@slotform/node/live`
(`plugins/node/guide/live.md`).

**Check:** `pnpm check` passes, and under `pnpm dev` the list shows "Show more" until the last page.
