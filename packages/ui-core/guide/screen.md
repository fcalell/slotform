# Build a screen

A screen is the app's route file, composed from the roster: you choose components, props and
order, and the look is the roster's, decided in [voice](./voice.md). Work the steps in order; a
phone screen follows `node_modules/@slotform/expo/guide/add-a-phone-screen.md`.

## 1. Read the app

Read the app's `ui/` directory and two existing screens, so a product molecule is reused.

## 2. Pick the pattern

Choose the pattern the screen implements (a list, a record, a settings column, a form, a static
page) and open its [worked example](./examples.md). Its roster parts, its owned controls and its
review conditions are what the screen is built from and checked against in step 6. Where no
pattern fits, take the nearest and write down what differs.

## 3. Map every part to the roster

Use `node_modules/@slotform/react-ui/guide/rules.md` for web components and [voice](./voice.md) for visual foundations. See `node_modules/@slotform/cli/guide/shortfall.md` for gaps.

## 4. Compose

```tsx
const projects = api.projects.list.query();

<Section
  title="Active"
  items={projects.select((rows) =>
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
the same way, and go through the worked example's review conditions on the shots and on the
running screen.

**Check:** the run passes, a shot exists for every state, and every review condition holds. A
failed focus, contrast, legibility or overflow condition is a defect to fix, never polish. Which
of two passing renders looks better is the owner's call.
