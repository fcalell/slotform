# @slotform/node

Runs a Slotform app as one long-running Node process: the API, the built web client, WebSocket channels and your background services. It can also run without a port, with the services alone. It is the alternative to `@slotform/cloudflare`.

## Install

```bash
slotform add node
```

It needs `api()` beside it. The subpaths are the `exports` of `package.json`, each documented in its types.

## Guide

[The Node server](./guide/server.md): production, the bundle, services and sockets.

## License

MIT
