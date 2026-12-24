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
