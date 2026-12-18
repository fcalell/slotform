---
"@slotform/cli": minor
"@slotform/react": minor
"@slotform/vite": minor
---

`init` writes the plugin-dependent parts of `package.json` once the plugins resolve: React declares `react`, `react-dom` and their types, Vite the `#/*` imports, and the CLI `@types/node` for a project that runs under Node, so a React UI site type-checks as scaffolded. Whether an app is a project of an enclosing pnpm workspace is pnpm's own listing rather than a glob the CLI matches; `init` and `slotform plugin init` write the manifest first, so pnpm can answer.
