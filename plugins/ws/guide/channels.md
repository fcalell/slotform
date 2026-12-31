# WebSocket channels

Add `ws()` alongside a listening `node()`. Set the maximum incoming message size in bytes with `ws({ frame })`. The default is 1 MiB. Keep the HTTP body limit in Node.

- Define a channel with `defineChannel` from `@slotform/ws/protocol` in a file both sides can import. The schemas describe what each side sends.
- In a service, call `sockets(http)` from `@slotform/ws/server` and register the channel before the service starts accepting requests.
- Without `admit`, any connection allowed by the server can join. A server without auth can have anonymous connections. Check `receives` for access that can change after a join.
- `broadcast` reaches everyone still allowed in the channel. Send one person's data with `conn.send`.
- Deleting a session yourself leaves a window until the next authorization check. Call `retire` on the hub to end access at once.
- Use `createWsClient` from `@slotform/ws/client` for plain subscriptions. With the Query plugin use `createLiveClient` and `channelRead` from `@slotform/ws/live`. Give the live client the same installation as its API so caller changes and pending writes stay isolated.
- Unsubscribe when a view closes. Close the client when its owner stops.

For a manual install, `@slotform/ws/live` needs `@slotform/query`, `@slotform/ui-core` and `@tanstack/react-query` in the app. Slotform setup adds these dependencies when you configure both WS and Query.
