# @slotform/query

Query plugin for the `slotform` framework: the api's procedures as TanStack Query reads and acts. It holds the query client, the query utils over the typed client, the read builder, the org-rules ability, and the port that `@slotform/ui-core`'s read hooks run on, so the UI plugins draw reads without depending on TanStack, oRPC or CASL.

**Stack:** TanStack Query 5 (`@tanstack/react-query`) + CASL

## Install

```bash
slotform add query
```

It requires `api`. The query plugin supplies `@tanstack/react-query` as an app dependency; the app reaches it only through `api`. For native provider setup and the optional network listener, see [the provider guide](./guide/provider.md).

## Guide

Drawing the api's reads lives in `guide/`, indexed into a consumer's `.slotform/guide.md`:
[`reads.md`](./guide/reads.md), [`pages-and-streams.md`](./guide/pages-and-streams.md), [`preload.md`](./guide/preload.md),
[`acts.md`](./guide/acts.md), [`abilities.md`](./guide/abilities.md) and
[`provider.md`](./guide/provider.md). Building the typed client is the `api` plugin's
[`client.md`](../api/guide/client.md).

## Exports

| Subpath | Purpose |
|---------|---------|
| `@slotform/query` | `query()` |
| `@slotform/query/tanstack-query` | `createApi()` (the app's `api`), `scoped()`, `useScoped()`, `useQuery()`, `useMutation()`, `useRefresh()`, `useOnline()`, `skipToken`, `QueryProvider` (the client and the port ui-core's hooks and the UI components run on), `createQueryClient()`, `useAbility()` (source, for the bundler) |
| `@slotform/query/read` | `read()`, `streamRead()`, `StreamRead`, `windowRead()`, `ensurePages()`, `extendWindow()`, `retryOnce()`, `isStreamQuery()`, `watchUnheld()` |
| `@slotform/query/acts` | `issues()`, `refusal()`, `retries()`, `heldAct()`, `watchActs()`, `whenReconciled()`, `guardReach()`, `Reach` |
| `@slotform/query/api` | `apiOf()`, `Api`, `Sent`, `WritesMeta`: the operations bound as queries and mutations over a client and the generated schema |
| `@slotform/query/ability-client` | `ability()`, `orgRules()`, `composeAbility()`, `PackedRulesLike`, `RecordRules` |
| `@slotform/query/caller` | `retireOnCallerChange()` (the provider runs it): a new caller's client keeps none of the previous caller's answers; `callerLost()` and `onCallerChange()` for a transport that hears or must follow the caller |
| `@slotform/query/listen` | `listenQueries()`: TanStack's online and focus managers on the platform's listeners |
| `@slotform/query/preload` | `preload()`: a route's reads warmed before it mounts; `hold()`: the same, settling once they answered, for a route's head |
| `@slotform/query/net` | `listen`: the phone's network (`expo-network`) and foreground (`AppState`) for `QueryProvider listen` (source, for the bundler) |

The model these build on (`Query`, `Selection`, `Datum`, `select`, the hooks) is `@slotform/ui-core`'s `read`, `acts`, `scope` and `react/*` subpaths.

## License

MIT
