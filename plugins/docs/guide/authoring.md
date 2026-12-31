# Writing documentation

Add a file such as `content/docs/setup/install.md`. Its address is `/docs/setup/install/`. Use `index.md` or `index.mdx` for the landing page of a directory.

```md
---
title: Install the app
description: Set up a local copy and check that it starts.
---

## Before you start

Check that you have permission to install software.
```

The route renders the title as the main heading. Start sections at level two. Link to the public address, not the source file.

## Arrange the sidebar

Each folder groups its pages. To rename a group or change its order, add [Fumadocs metadata](https://fumadocs.dev/docs/headless/page-conventions) in that folder. For example, in `content/docs/setup/meta.json`:

```json
{ "title": "Getting started", "pages": ["install", "..."] }
```

Leaving a page out of navigation does not make it private. The static build, sitemap and search still include it.

## Customize the reader

Edit `docs.$.tsx` in your routes directory to change the layout or pass components to the MDX body, for example `<Body components={{ Demo }} />`. Use `<Demo />` in an MDX article. Components must render at build time as well as in the browser.

The adjacent `-docs-search.tsx` loads on demand. Keep its index import there so readers who never search do not download the index. The files under `.slotform/docs/` are generated. Do not edit them.
