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

The look has two choices, both optional: the hue of the accent, and the mode of a person who has chosen none (without it, the one of their system).

```ts
reactUi({ theme: { accent: 42, mode: "dark" } })
```

`useLook` from `@slotform/react-ui/lib/look` lets the person change both on their device. `words` translates the text that components draw on their own, all of it at once.

Each component has its own subpath under `@slotform/react-ui/components/`, documented in its types.

## Guide

[Screenshots with your own browser driver](./guide/web.md). Accessibility, acts and reads are in [`@slotform/ui-core`](../../packages/ui-core/README.md#guide).

## License

MIT
