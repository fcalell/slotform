# @slotform/docs

Publish a documentation section in a static [Slotform](https://github.com/fcalell/slotform) React site. Each article ships as HTML. Search runs in the browser, without a search service. The route and its markup belong to your app.

## Get started

In an app with React file routes and `react({ rendering: "static" })`:

```sh
pnpm exec slotform add docs
pnpm exec slotform dev
```

Open `/docs/` and edit `content/docs/index.mdx`. Only build content you trust. MDX can execute code.

See the [authoring guide](guide/authoring.md) for navigation, search and custom components.
