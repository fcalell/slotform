# Add a route

A new URL in the web app is one file in `src/app/routes/`, the data it reads, and the screen it
renders. Work the steps in order; each names the page it needs and ends with its check.

## 1. Place the file

Decide the URL, its parameters and the layout that wraps it, then pick the file that serves it:
a directory's `index.tsx` for the directory's own URL, `$name` for a parameter, a `_name`
directory for a layout that adds no segment. Page: [routes](./routes.md), its naming table.

**Check:** you can write the file's path and the URL it serves.

## 2. Create it

Create the file empty while `pnpm dev` runs, and the router fills in its `createFileRoute` call
with the right path; outside dev, write the `Route` export yourself and run `slotform generate`.
Page: [routes](./routes.md).

```tsx
// src/app/routes/projects/$projectId.tsx
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/projects/$projectId")({ component: Project });

function Project() {
  const { projectId } = Route.useParams();
  return null; // the screen, step 4
}
```

**Check:** `slotform generate`, then `pnpm check` passes, and the URL renders under `pnpm dev`.

## 3. Read its data

Read what the screen shows through the typed client as a `read`, keyed by the route's parameters.
An operation the route needs that does not exist yet is added first, by the add-an-operation
steps (`node_modules/@slotform/api/guide/operations.md#add-an-operation`). Page:
`node_modules/@slotform/query/guide/reads.md`.

```tsx
const project = (id: string) => orpc.projects.get.read({ id });
```

Warm it in the route's `loader` with `preload` from `@slotform/query/preload`, giving it
the query client the loader finds in `context`, and build the component's read through the same
function. With `reactUi()`, a pointer or focus resting on a link to the route
then preloads it. Page: [routes](./routes.md), preloading.

```tsx
export const Route = createFileRoute("/projects/$projectId")({
  loader: ({ context, params }) => preload(context.queryClient, project(params.projectId)),
  component: Project,
});
```

**Check:** `pnpm check` passes, and the data arrives under `pnpm dev`.

## 4. Compose the screen

Compose the route's component from the roster, with every state the data can be in, then have it
judged. Page: the screen recipe, `node_modules/@slotform/ui-core/guide/screen.md`.

**Check:** the screen recipe's sign-off.

## 5. Link to it

Reach the route from where the user starts: a `Link` or a `navigate` with its typed path and
params. Page: [routes](./routes.md), typed routes.

```tsx
<Link to="/projects/$projectId" params={{ projectId: project.id }}>{project.name}</Link>
```

**Check:** `pnpm check` passes, and the link opens the route under `pnpm dev`.
