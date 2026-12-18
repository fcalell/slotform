# Phone routes

The phone app's screens are expo-router files under `src/app/` (or `expo({ routes: { appDir } })`).
Each file's default export is the screen at its path. The generated entry, `.slotform/entry.tsx`,
mounts expo-router over that directory inside every provider the plugins contribute, so the app
writes no `App` component and calls no `registerRootComponent`.

| File | Route |
| --- | --- |
| `src/app/_layout.tsx` | Wraps every route: the root layout |
| `src/app/index.tsx` | `/` |
| `src/app/projects/index.tsx` | `/projects` |
| `src/app/projects/[id].tsx` | `/projects/<id>`, the segment read with `useLocalSearchParams<{ id: string }>()` |
| `src/app/projects/_layout.tsx` | Wraps the routes under `/projects` |

## The root layout

The app owns navigation and screen components. Define the stack in the root layout. Mount any [query](./api-client.md) and [sign-in](./native-auth.md) providers above the screens that use them.

```tsx
import { Stack } from "expo-router";

export default function Layout() {
  return <Stack />;
}
```

Add a `+not-found.tsx` route for a custom unmatched address. Without a plugin contributing a fallback, Slotform does not write that file.

## Navigating

Use `Link` or `router` from `expo-router`. With file routing enabled, `slotform generate` writes route types to `.slotform/routes.d.ts`. After adding or removing a route, regenerate and run the app's typecheck.

```tsx
<Link href="/projects/12">Project 12</Link>
```

The example requires the project route in the table above. A route file alone does not start a query on press. If the app warms data before navigation, use the same scoped read for preloading and rendering.
