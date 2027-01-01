# Screenshots with your own browser driver

`slotform screens` already holds motion still. For another driver, emulate `prefers-reduced-motion: reduce`:
the stylesheet then draws every part without animation or transition.

# Navigation

Spread a navigation link on a Row, Button, menu item or shell place. Keep both `href` and `onFollow`: the latter applies only in the current tab. Copying a link or opening it in a new tab uses the address. A plain link works without a router.

Inside a component read `useRoute()` or obtain `useNavigate()` from `@slotform/react-ui/lib/navigate`. Pass the bound function to non-component callers. There is no ambient navigator. Use a link rather than a callback for navigation alone.

# Workspaces

For a standalone equal pair use `Panes` with `left`, optional `right` and `front`. For nested routes, use `Workspace` and `WorkspacePage` from `@slotform/react-ui/lib/router` inside the [navigation provider](../../react/guide/web-app.md#navigation).

```tsx
<Workspace layout="progressive" maxPanes={3}>
  <Outlet />
</Workspace>
```

Return `<WorkspacePage><YourPage /></WorkspacePage>` from each participating route component, including leaves. It renders the child outlet beside your page, so hiding the column does not hide a descendant. Structural routes use an ordinary outlet without a page. Do not mount another outlet inside the page. Put a `Pane` or `CanvasPane` at the top of the content to get the automatic exit. Close returns to an adjacent parent. Back returns to a covered parent. Native browser Back follows actual visits.

Use `balanced` (default) for peers, `progressive` to favor the deepest page, or `master` for a leading canvas and its inspector. The limit counts visible destination columns, not levels. The system sizes them from available space and keeps the nearest ancestors that fit. Leave widths and proportions to the design system.

A child opens alongside by default. Use `staticData: { presentation: "replace" }` to cover the previous page in its column or `"full"` to start a new group. Neither changes browser history policy. For a wildcard pass the scoped pages from `useTrail(children)` as `trail` and supply `presentation(step, index)` instead of an outlet.

Use `tool` for temporary content outside navigation. Include its own close control and render the supplied shortcuts in `header`. Use `locked` to keep the current activity reachable, `tool.exclusive` to reserve the row for the tool and `cover` for a review with its own cancellation. Release tool resources in the app. Covered content stays mounted until its route or authority goes away.
