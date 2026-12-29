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
