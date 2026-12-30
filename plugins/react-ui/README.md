# @slotform/react-ui

Build responsive React screens with Slotform's components. The plugin sets up Tailwind CSS, fonts and the initial color mode for a React and Vite project.

```sh
pnpm exec slotform add react-ui
```

For a link that looks like a button, pass its destination directly:

```tsx
import { Button } from "@slotform/react-ui/components/button";

export function HandbookLink() {
  return <Button narrow label="Open the handbook" href="/handbook" />;
}
```

Browse the [component stories](../../apps/showcase/src/components) for usage examples. See [accessibility](../../packages/ui-core/guide/accessibility.md), [actions and data](../../packages/ui-core/guide/behavior.md) and [screenshots](guide/web.md).

[Slotform](https://github.com/fcalell/slotform#readme) · [MIT license](https://github.com/fcalell/slotform/blob/master/LICENSE)
