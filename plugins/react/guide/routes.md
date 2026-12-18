# Routes

The web app's routes are TanStack Router file routes in `src/app/routes/`: one file, one route.
The router reads the directory on its own; there is no route list to keep.

```
src/app/routes/
  __root.tsx            # the root route: wraps every route
  index.tsx             # /
  settings.tsx          # /settings
  projects/
    route.tsx           # wraps every /projects route
    index.tsx           # /projects
    $projectId.tsx      # /projects/:projectId
  _signed-in/
    route.tsx           # a pathless layout: wraps its children, adds no URL segment
    notifications.tsx    # /notifications
  (marketing)/
    pricing.tsx         # /pricing: a group only organizes files, no segment, no layout
  -components/
    project-card.tsx    # ignored by the router: code a route imports
```

| Name | Means |
| --- | --- |
| `__root.tsx` | The one root route. `slotform init` writes it rendering `<Outlet />`; with `query` its router context is `query`'s `useRouterContext` result, `{ queryClient }`; app-wide providers and the app's frame go here |
| `index.tsx` | The directory's own URL |
| `route.tsx` | The directory's layout: it renders `<Outlet />` where its children go |
| `$name` | A path parameter, read with `Route.useParams()` |
| `_name` | A pathless layout: its file or `route.tsx` wraps its children, and the URL skips it |
| `(name)` | A group: a directory for files alone, adding neither a segment nor a layout |
| `-name` | Ignored by the router: components, hooks and helpers that belong to a route sit beside it |

## A route file

Each file exports `Route`, made by `createFileRoute`. The path string is the generator's: it
fills a new empty file and rewrites the string when a file moves, so never edit it by hand.

```tsx
// src/app/routes/projects/$projectId.tsx
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/projects/$projectId")({ component: Project });

function Project() {
  const { projectId } = Route.useParams();
  return <Link to="/projects/$projectId" params={{ projectId }}>Permalink</Link>;
}
```

## Preloading a route's data

A route warms what its screen reads from its `loader` with `preload` (`node_modules/@slotform/query/guide/preload.md`).

With `reactUi()` in the config, a pointer or focus resting 50 ms on a link to a route runs its
loader and fetches its code, so the open that follows is often a cache hit; the query cache's `staleTime` decides whether a
request goes out.
A search-driven input goes in the route's `loaderDeps`.

## Typed routes

`slotform generate` writes the route tree to `.slotform/routeTree.gen.ts`, and the dev server and the
build rewrite it as files change. `.slotform/routes.d.ts` registers the router over it, so `Link`,
`useNavigate`, `redirect` and `Route.useParams` are typed: a path or parameter that no route
serves fails the type-check. After adding, moving or deleting a route file outside `slotform dev`,
run `slotform generate` before `pnpm check`.

## Rules

- These are the web app's routes. The API's `src/worker/routes/` are another thing: operation
  files, whose every export must be an object of operations
  (`node_modules/@slotform/api/guide/operations.md`); `createFileRoute` and its `Route`
  belong only in `src/app/routes/`.
- Keep a route file to its route: the `Route` export and the components it renders. A component
  two routes share lives in the app's `ui/` or a `-components/` directory, never in another
  route file.
- An address no route serves needs no route of yours: with `reactUi()` the router draws its
  not-found page. A `$.tsx` catch-all or a route's `notFoundComponent` replaces it.
- With `reactUi()` and `auth()` in the config, an organization lives at `/<slug>`, so every
  route's first static segment (`settings`, `notifications`) is a slug auth refuses. Name a top-level
  route knowing it takes that word from every organization.

**Check:** `slotform generate`, then `pnpm check` passes.
