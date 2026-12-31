# @slotform/query

Connect Slotform operations to TanStack Query. When a mutation changes a record, the client can refresh affected queries without a second list of cache keys in your UI.

```sh
pnpm exec slotform add query
```

Requires the API plugin. The React and Vite plugins are optional. When configured, React installs the Query provider and router context, and Vite shares one copy of TanStack Query. See [queries and writes](guide/queries.md) for handling edits, conflicts and lost replies.

[Slotform](https://github.com/fcalell/slotform#readme) · [MIT license](https://github.com/fcalell/slotform/blob/master/LICENSE)
