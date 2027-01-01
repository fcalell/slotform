# The web app

What the types and the generated files do not say.

- **Give the API and auth clients no address.** The dev server passes the worker's paths through, so the browser
  stays on one origin, as in production. With an absolute address the session cookie becomes third-party.
- **A top-level route takes its word from every organization.** With `reactUi()` and `auth()`, an organization
  lives at `/<slug>`, and new ones may not use a route's name. One that already has the slug `reports` loses its
  address when you add `/reports`: check before you ship the route.
- **The app cannot be shown in a frame.** Every page is served with `frame-ancestors 'none'`, and no option
  changes it.
- **Write no `useMemo`, `useCallback` or `memo` for speed.** The React Compiler does it, in your code and in the
  `@slotform` packages. No other dependency is compiled.
- **Run `slotform generate` after you add, move or delete a route file** while `slotform dev` is stopped. The types of
  links come from the generated tree.

## Navigation

Use ordinary file routes and links for independent pages. For a workspace, put `Navigation` from `@slotform/react/navigation` inside the router above the pages that share it. Use the generated tree and native outlets. The [workspace](../../react-ui/guide/web.md#workspaces) derives the parent from participating pages. Pass a stable `authority` that changes when the user loses access to the work.

Build a link with `useNavigation().link({ to, params, search })`. Keep both its href and its same-tab handler. The default opens a new visit. Use `{ history: "replace" }` to replace a visit, `{ history: "return" }` for a known parent and `foreground` for an explicit focus request. Use `open(target)`, `replace(target)` or `close(parent)` after an action. Pass the original navigator to asynchronous work. Use `current()` before applying other effects, or `leave(operation, go)` to continue only after success in that visit.

Protect work with `useNavigationGuard`. Use `leaves` to compare the next matches with the scope or view holding the edit, not its visibility. Return true from `confirm` to allow departure. Release abandoned buffers in `discard`, after commit. A save is not undone if another guard refuses. Provide a way to answer even when a descendant covers the editor.

For arbitrary-depth navigation inside a wildcard, use `defineTrail` from `@slotform/react/trail`. Declare places, parameterized families, ordered step fields and allowed relationships. Parse the encoded suffix of the matched route before mounting its scope. Build links with the same definition. A valid path does not authorize the data. Keep preloading read-only. Opt into place resumption only for addresses safe to keep in memory.

## Static sites

Set `react({ rendering: "static" })` to publish the client directory on a static host with directory indexes.
Development still starts the client directly. The production build renders each page, writes a sitemap
using the app domain and hydrates the whole React tree. Leave the option out for client rendering.

Use the route's `head` for its title, description and sharing metadata. The app supplies the defaults.
For a route such as `/guides/$slug`, set `staticData: { staticPaths: ["/guides/setup", "/guides/access"] }`
on the route. Supply unencoded paths from the site root, without a query or fragment. The build rejects
missing, duplicate and mismatched paths. Static URLs and typed links end in a slash. Do not list paths for
routes without parameters.

Loader results and the generated pages are public. Await all data in the loader. Keep browser-only work
in effects or event handlers, and render the same initial view in the browser as at build time.
