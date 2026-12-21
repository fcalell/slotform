# The web app

`react()` makes the app's web client: React 19 with the React Compiler, built and served by
Vite, routed by the files in `src/app/routes/` (the [routes](./routes.md) page). `vite()` runs
the dev server and the build; `react()` requires it, so both sit in `slotform.config.ts`. Slotform
writes the HTML shell, the entry, the providers module and the Vite config under `.slotform/`; the
app writes routes and the code they import.

```ts
// slotform.config.ts
plugins: [
  vite(),
  react({ title: "Acme", description: "Projects for teams", icon: "/mark.svg", themeColor: "#0b0b0f" }),
  reactUi(),
],
```

## `react()` options

| Option | Default | What it does |
| --- | --- | --- |
| `title` | `app.name` | The document's `<title>` |
| `description` | none | `<meta name="description">` |
| `icon` | none | The app's icon and logo: a URL, usually a file in `public/` (`"/mark.svg"`), or `{ light, dark }` for one per colour scheme. It is the page's `<link rel="icon">` (a pair is two links, each under its `prefers-color-scheme`) and, with `reactUi()`, the mark that heads the `Gate` beside the app's name (`app.name`), in `light` or `dark` by the theme's mode; with none the link is `data:,` (the browser requests no `/favicon.ico`) and no mark is drawn |
| `logo` | none | The app's drawn lockup, its symbol and its name as one image: a URL, usually an SVG in `public/`, or `{ light, dark }` for one per colour scheme. With `reactUi()` and an `icon` it heads the `Gate` in place of the icon and the name text, 40 px tall, its width from its own proportion and held to the row, the app's name as its alt; a logo that fails to load leaves the icon and the name. The favicon is `icon` alone |
| `themeColor` | none | `<meta name="theme-color">` |
| `lang` | `"en"` | `<html lang>` |
| `routes` | `{ dir: "src/app/routes" }` | The routes directory, from the app's root |

The shell already sets the charset and a viewport with `viewport-fit=cover`; there is no
`index.html` to edit.

## `vite()` options

| Option | Default | What it does |
| --- | --- | --- |
| `port` | `3000` | The dev server's port; `http://localhost:<port>` is a dev origin the worker trusts unless `app.origins` is set |
| `restart` | `"never"` | Restart the dev server when it exits: `"on-crash"` or `"always"` |
| `maxRestarts` | `3` | How many restarts `restart` allows |

A taken port stops the dev server with a message naming `vite({ port })`.

## Dev

`slotform dev` serves the app at `http://localhost:<port>` with hot reload. The dev server proxies
every path the worker owns (the API's `/rpc`, auth's `/api/auth`, and `/ws` on the node target)
to the worker's dev process, so the browser reaches the API on the page's own origin, exactly as
in production. The API client and the auth client therefore take no `baseURL` and no absolute
`url`: their defaults are relative, and the session cookie is first-party.

## Framing

A Slotform app is never framed. In dev, on Cloudflare and on node, every document and asset carries
`Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY`, and there is no
option to allow embedding. A `public/_headers` on Cloudflare: cloudflare's deploy page
(`node_modules/@slotform/cloudflare/guide/deploy.md`).

## Files the app owns

- `src/app/lib/api.ts`: the typed client, `export const api = createApi<AppRouter>()` (`node_modules/@slotform/api/guide/client.md`). `slotform init` writes it when `query()` is configured; an app that adds `query()` later creates it from that page's snippet.
- `src/app/`: the routes and every module the web app imports. `#/` in an import is `src/`,
  extension included (`import { api } from "#/app/lib/api.ts"`), through the `imports` field
  `slotform init` writes.
- `public/`: static files served as they are at `/` (`public/favicon.svg` is `/favicon.svg`).
- `slotform build` writes the built client to `dist/client/`; never edit it.

## Rules

- Write no `useMemo`, `useCallback` or `React.memo` for speed: the React Compiler memoizes
  every component and hook. Follow the Rules of React, which the compiler relies on. The build
  compiles your code and the `@slotform` packages installed under `node_modules`, and no other
  dependency (the phone compiles the same set); the dev server's pre-bundled copies of those
  packages run uncompiled.
- Never write a Vite config, an `index.html` or an entry file: they are generated, and a change
  to them is an option on `react()`, `vite()` or a shortfall
  (`node_modules/@slotform/cli/guide/shortfall.md`).

**Check:** `slotform generate`, then `pnpm check` passes, and the page loads under `pnpm dev`.
