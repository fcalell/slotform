# showcase

Two things that show `@slotform/react-ui`: a page for each component (`src/components/*.stories.tsx`), and one small
app that signs in, lists, edits and deletes projects on the real server. The app is the first consumer of the screens
workbench (`@slotform/screens`).

```bash
pnpm showcase                  # from the repo root: builds the workspace chain, then slotform dev on :3000
pnpm stories                   # the component pages on :6006
pnpm --filter showcase build   # slotform build
```
