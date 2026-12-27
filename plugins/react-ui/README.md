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

## A page that runs somebody else's code

`Sandbox` draws a page that a server gives, in a frame that shares nothing with the app. The page inside uses the same components and calls `seal` from `@slotform/react-ui/lib/sealed`. The frame then wears the look of the app, is as high as what it draws, and is ended when it breaks, floods the app with messages or answers no more. `sealedDocument` from `@slotform/react-ui/node/document` builds the script and the style of such a page. It needs `esbuild` and `tailwindcss`. `heldFaces` from `@slotform/react-ui/node/fonts` gives the fonts of the look with their files inside, for a page that is drawn where no app hands them over. The server that gives the page also seals it, with its Content-Security-Policy. The server's page holds `SEALED_OPENING` from `@slotform/react-ui/node/opening` in the first `<script>` of all: it opens the line to the app, and it tells the app which presses are the person's, so `onOpen` can ask before it acts on a message.

## Guide

[Screenshots with your own browser driver](./guide/web.md). Accessibility, acts and reads are in [`@slotform/ui-core`](../../packages/ui-core/README.md#guide).

## License

MIT
