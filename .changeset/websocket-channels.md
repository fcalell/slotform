---
"@slotform/node": minor
"@slotform/ws": minor
"@slotform/cli": minor
---

WebSocket channels are opt-in. Add `ws()` from `@slotform/ws` beside `node()`, move `bounds.frame` to `ws({ frame })`, and get the hub with `sockets(http)` from `@slotform/ws/server`. Manual servers pass `upgrade: socketUpgrade()` to `serveHttp`. Import channel definitions from `@slotform/ws/protocol` and fixture controls from `@slotform/ws/serve`.

Use `createWsClient` from `@slotform/ws/client` without Query. For reactive reads, import `createLiveClient` and `channelRead` from `@slotform/ws/live`. The route and wire format are unchanged.
