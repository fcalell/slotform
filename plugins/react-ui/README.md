# @slotform/react-ui

The web half of the Slotform design system: the CLI plugin that writes the app's stylesheet on Tailwind v4, loads the fonts and sets the mode before the first paint, with the React components.

## Install

```bash
slotform add react-ui
```

The config needs `vite()` and `react()` beside it. The plugin adds Tailwind to the app itself.

```ts
// slotform.config.ts
import { defineConfig } from "@slotform/cli";
import { react } from "@slotform/react";
import { reactUi } from "@slotform/react-ui";
import { vite } from "@slotform/vite";

export default defineConfig({
  app: { name: "my-app", domain: "example.com" },
  plugins: [vite(), react(), reactUi()],
});
```

Each component has its own subpath under `@slotform/react-ui/components/`, documented in its types.

## Guide

[Web traps](./guide/web.md): what the types do not say. Accessibility, acts, forms and reads are in [`@slotform/ui-core`](../../packages/ui-core/README.md#guide).

## License

MIT
