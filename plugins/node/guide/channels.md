# Channels

A channel carries typed messages between the Node server and the app over one WebSocket at `/ws`.
A [service](services.md) registers it on the hub its `start` receives; this page covers declaring
one, the client side, and who may connect. Drawing a channel's data on a screen is [live](live.md).

A channel is declared once with `defineChannel` from `@slotform/node/ws`, in a module the
server and the app both import. Its zod schemas type every message both ways.

```ts
// src/shared/channels.ts
import { defineChannel } from "@slotform/node/ws";
import { z } from "@slotform/api/schema";

export const board = defineChannel("board", {
  server: { snapshot: z.object({ cards: z.array(z.string()) }), tick: z.object({ at: z.number() }) },
  client: {},
});
```

The hub takes `onSubscribe(conn)`, `onUnsubscribe(conn)` and `onMessage.<type>(payload, conn)`;
`conn.id` is stable for the socket's life. In the app, `createWsClient()` from
`@slotform/node/client` (which, like `@slotform/node/live`, needs the `query` plugin) opens one socket to `/ws` on its first subscribe, and
`client.subscribe(board, { onMessage: { tick(payload) {} }, onStatus(status) {} })` answers a
subscription with `send(type, payload)` and `unsubscribe()`. The client reconnects on its own and
subscribes again, so a channel that sends a snapshot in `onSubscribe` stays consistent. A session
that ended (close code 1008) is not retried until `reconnect()` or a new subscribe. A `send` made
before the socket is open is queued (the newest `SEND_QUEUE_MAX` are kept) and goes out after the subscribes.

## Who is connected

`/ws` is authenticated and origin-checked before the socket opens, because a browser applies no
CORS to a WebSocket. An upgrade off the worker's CORS list (the production origins, plus the dev
origins under `pnpm dev`; on a further listener, its own origin alone) is refused with 403, and so
is one with no valid session when the app has `auth()`. An upgrade with no `Origin` is refused too,
unless the app has `auth()` and it carries `Authorization: Bearer`, a header no browser page can set on a WebSocket: a
headless daemon sends its device key so, which `createWsClient({ url, headers })` sets on the
upgrade (a browser ignores `headers`), and it is judged by that key alone, its cookies unread. The
session is read from the database, past the cookie cache, so a revoked one opens nothing.

Every handler's `conn` carries the session the socket opened with, `conn.session`: `{ user, session }`
as `auth.api.getSession` answers, or `null` when the app has no auth. A channel decides who may join
it with `admit(conn)`, read after the session is read again and before the connection joins: a
connection it refuses receives nothing from the channel, and its messages there are dropped, as for
any connection that has not joined. A channel with no `admit` admits anyone signed in, and one whose
data is per user still decides what each connection sees.

```ts
const channel = ws.channel(notifications, {
  admit: (conn) => typeof conn.session?.user.id === "string",
  onSubscribe(conn) {
    const userId = String(conn.session?.user.id);
    conn.send("snapshot", { items: itemsFor(userId) });
  },
});
```

`broadcast` reaches every subscribed connection, so a channel whose data is per user or per
organization sends it with `conn.send` to the connections that may read it. The session is read
at the upgrade and read again, past the cookie cache, before each subscription joins, and every
30 seconds while the connection is held, so a session, key, grant or membership ended by another
server on the same database closes its connections here without a notification; nothing is
sent or queued for a connection whose session has expired. A connection is bound to the
organization its session had active when it last joined: a member who is no longer one is refused.
When auth reports lost authority (a session or device key deleted, a grant revoked or replaced, a
membership removed, left or deleted with its organization, an account deleted), every connection
it matches loses its subscriptions and its unsent frames together and closes with code 1008
(`authority lost`), or is cut off when frames were still buffered; connections it does not match
stay. A connection whose credentials cannot be read (the database is away) is cut off after two
further sweeps, and the client reconnects through the upgrade's own check. Authority your code
ends another way (a row deleted directly) closes at the next read, or at once when reported with
`ws.retire({ kind: "session", sessionId, userId })` (or `grant`, `membership`, `account`) on
the hub `start` received. A membership condition of your own (`defineMembership`) is not read here:
a handler that honours one checks it on each message.

A mounted route authenticates by the same rule, so it checks no `Origin` of its own: a bearer key
is read on any request, and a cookie only from one of the app's pages, an `Origin` on the CORS list
(on a further listener, its own) or a `GET` or `HEAD` with none, which a browser sends from the app's
own page (an image, a link). A page elsewhere that sends the user's cookie, and a write with no
`Origin`, are anonymous. Answer `401` on `null`, and change no state on a `GET`.

```ts
http.mount("/sync", async (request) => {
  const session = await http.session(request);
  if (!session) return new Response("Unauthorized", { status: 401 });
  return handleSync(session.user.id, request);
});
```

