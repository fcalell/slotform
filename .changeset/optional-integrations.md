---
"@slotform/cli": patch
"@slotform/query": patch
"@slotform/screens": patch
"@slotform/ws": patch
---

Use `screens({ stories: false })` to serve and drive the live app without generating stories or installing Storybook, Vitest or MSW. The default still includes stories.

Query no longer installs the Slotform React and Vite plugins. Plain WebSocket clients no longer need UI Core. Setup includes UI Core for live reads when both Query and WS are configured.

Adding or removing a plugin now compares the dependencies selected by each configuration, retaining dependencies imported by the app.
