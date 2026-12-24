# @slotform/api

The API of a Slotform app. The app defines each operation once, and the plugin generates the worker, the typed client, the command line and the MCP tools from it. Hono, oRPC and Zod run inside, and the app imports none of them.

## Install

```bash
slotform add api
```

It needs `cloudflare()` or `node()` beside it, unless the app uses another app's server. The subpaths are the `exports` of `package.json`, each documented in its types.

## Guide

[Operations and the worker](./guide/operations.md): the files it picks up by name, and the traps.

## License

MIT
