# Build a screen

A screen is the app's route file, composed from the roster: you choose components, props and
order, and the look is the roster's, decided in [voice](./voice.md). Work the steps in order; a
phone screen follows `node_modules/@slotform/expo/guide/add-a-phone-screen.md`.

## 1. Read the app

Read the app's `ui/` directory and two existing screens, so a product molecule is reused.

## 2. Pick the anchor screen

Open the voice page's pinned screen of the pattern the screen implements (a list, a record, a
settings column, a form). Where no pinned screen fits, search Mobbin for Linear's screen of that
pattern, one query, and pin it on the voice page with the pattern it answers. The pinned screen is
what the render is stood beside in step 6.

## 3. Map every part to the roster

The platform's rules page is `node_modules/@slotform/react-ui/guide/rules.md` (or `@slotform/native-ui`'s), the tokens are `node_modules/@slotform/ui-core/DESIGN.md`, and a shortfall is defined in `node_modules/@slotform/cli/guide/shortfall.md`.

## 4. Compose

```tsx
const projects = orpc.projects.list.read();

<Section
  title="Active"
  items={projects.at((rows) =>
    rows.map((p) => ({ key: p.id, title: p.name, href: `/projects/${p.id}` })),
  )}
  empty={{ sentence: "No project yet.", act: { label: "New project", onAct: create } }}
/>
```

A route's `loader` warms what the screen reads: `node_modules/@slotform/react/guide/routes.md`.

## 5. Draw every state

**Check:** each state is reachable by a route, a fixture or a control, written down.

## 6. Look

Shoot the screen: `slotform screens test --screen <it> --mode dark --width 320,1920 --state data,empty --shots shots/<round>`,
adding `--open <control text>` for each layer the screen opens. Screenshot each state from step 5
the same way, and stand each shot beside the anchor screen from step 2.

**Check:** the run passes, and a shot exists for every state.
