# @slotform/ws

## 0.5.0

### Minor Changes

- c24520b: WebSocket channels are opt-in. Add `ws()` from `@slotform/ws` beside `node()`, move `bounds.frame` to `ws({ frame })`, and get the hub with `sockets(http)` from `@slotform/ws/server`. Manual servers pass `upgrade: socketUpgrade()` to `serveHttp`. Import channel definitions from `@slotform/ws/protocol` and fixture controls from `@slotform/ws/serve`.
  
  Use `createWsClient` from `@slotform/ws/client` without Query. For reactive reads, import `createLiveClient` and `channelRead` from `@slotform/ws/live`. The route and wire format are unchanged.

### Patch Changes

- c24520b: Use `screens({ stories: false })` to serve and drive the live app without generating stories or installing Storybook, Vitest or MSW. The default still includes stories.
  
  Query no longer installs the Slotform React and Vite plugins. Plain WebSocket clients no longer need UI Core. Setup includes UI Core for live reads when both Query and WS are configured.
  
  Adding or removing a plugin now compares the dependencies selected by each configuration, retaining dependencies imported by the app.
- Updated dependencies [c24520b]
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [e60124c]
- Updated dependencies [c24520b]
  - @slotform/api@0.5.0
  - @slotform/cli@0.5.0
  - @slotform/query@0.5.0
  - @slotform/screens@0.5.0
  - @slotform/node@0.5.0
  - @slotform/vite@0.5.0
  - @slotform/ui-core@0.5.0
