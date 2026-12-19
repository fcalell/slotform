# @slotform/screens

The screens workbench for `slotform`'s web apps: one command serves every route of the app in
each state its queries can take, from typed fixtures, with no backend and no story, harness or
Storybook config in the consumer's repo.

## Install

```bash
slotform add screens
```

`slotform add screens` installs the workbench's packages into the app. It requires `react` (the
routes). With `api` the workbench answers the app's procedures from fixtures in each state; with
`query` it waits for the screen's reads. A static app with neither previews its routes in the data
state alone.

## Guide

Using the workbench starts at [`guide/screens.md`](./guide/screens.md); the full list of pages is the
plugin's `guide` in `src/index.ts`, indexed into a consumer's `.slotform/guide.md`.

## License

MIT
