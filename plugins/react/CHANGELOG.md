# @slotform/react

## 0.5.0

### Patch Changes

- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
  - @slotform/cli@0.5.0
  - @slotform/vite@0.5.0

## 0.4.0

### Minor Changes

- edbfe5a: `.slotform/outputs.json` names one completed generation. `slotform generate` stages its files, marks the set incomplete before it replaces the first one, and publishes the generation once every file, the route tree and the operation schema included, matches its digest. A generation that fails puts the last completed one back; one that is killed leaves a set that `slotform inspect` and a Vite build refuse and the dev server does not serve, and `slotform build` stops when the files change while it reads them. `@slotform/cli/outputs` exports `completedGeneration()` and `generationSettled()` for a tool that reads generated files, and a `GeneratedFile` another tool writes too says `rewritten: true`. The `@slotform/cli/write-artifact` export is gone.
- 9bc9aae: `init` writes the plugin-dependent parts of `package.json` once the plugins resolve: React declares `react`, `react-dom` and their types, Vite the `#/*` imports, and the CLI `@types/node` for a project that runs under Node, so a React UI site type-checks as scaffolded. Whether an app is a project of an enclosing pnpm workspace is pnpm's own listing rather than a glob the CLI matches; `init` and `slotform plugin init` write the manifest first, so pnpm can answer.
- b59e318: Breaking: the components are new. Each one is imported by its own path, `@slotform/react-ui/components/<name>`: accordion, avatar, button, canvas, check, columns, composer, confirm, copy, days, dialog, diff, digits, embed, field, files, filters, form, grid, icon, loading, look, menu, notices, order, pane, pick, progress, prose, qr, row, sandbox, screen, search, segments, setting, shell, slider, stacked, stages, stats, stepper, stone, switch, table, tag, talk-panel, text-link, thread, tip, trace, tree, wave, week and writer. The earlier components are gone, with what only they used: the `roster`, `derive` and `emit` paths of `@slotform/ui-core` among them.
  
  Breaking: the theme has only an accent and a mode, `reactUi({ theme: { accent: 42, mode: "dark" } })`, both optional. `size`, `radius`, `edges`, `elevation`, `loading`, `hue` and `fonts` are gone, as are `data-density` and the class names of the earlier tokens. `words` takes the words the new components use.
  
  Breaking: `react({ logo })` is gone. A screen's preview global of `@slotform/screens` sets classes only.
  
  Breaking: a control that saves at once shows what was chosen while the promise of its `onChange`, `onPick`, `onSave`, `onRename` or `onChoose` is open, goes back when it fails and says so in a notice: every choice, the days, the lists of texts, the texts, the name of a pane, the theme and the accent do now as the switch does. `useHeld` of `@slotform/react-ui/lib/act` does it for a control of the app, in place of `useHeldDraft`.
- 42adbda: Build file routes into static HTML and a sitemap with `react({ rendering: "static" })`. Even on large pages, visitors can read the content and follow section links before JavaScript loads. Hydrate the complete page in the browser, including its initial icons, theme and navigation state.

### Patch Changes

- 14b1e70: `slotform dev` generates again when an operation, a service, a web route or a phone route is added or removed, and applies a saved schema to the local database: no watcher on a folder had attached. A `WatcherSpec` is a `name`, a `path` from the app's root, which may not exist yet, and an optional `onEdit`; `paths`, `ignore`, `debounce` and `handler` are gone. A web route file added while the dev server runs is served without a restart.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- be2247b: The top-level route names auth reserves as organization slugs come from TanStack's own reading of the routes directory (route groups, pathless layouts, escaped names and non-nested segments resolve as the router does), read without writing any file, instead of a hand-written parse of file names.
- 0ab5fba: Expose client routing to deployment plugins. Cloudflare serves prerendered React routes as directory indexes instead of falling back to the homepage. Opt into the app's custom domain with `cloudflare({ customDomain: true })`.
- Updated dependencies [2cdeada]
- Updated dependencies [6bdf021]
- Updated dependencies [1518066]
- Updated dependencies [59b3a32]
- Updated dependencies [ee8a297]
- Updated dependencies [dd2fe18]
- Updated dependencies [69f3abe]
- Updated dependencies [edbfe5a]
- Updated dependencies [b5ca1c8]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [e8dbdf6]
- Updated dependencies [fdc6c26]
- Updated dependencies [de1ec28]
- Updated dependencies [248824f]
- Updated dependencies [14b1e70]
- Updated dependencies [e221afb]
- Updated dependencies [6b06a7b]
- Updated dependencies [0fce386]
- Updated dependencies [ffd8de0]
- Updated dependencies [926b09d]
- Updated dependencies [74a89cd]
- Updated dependencies [3480868]
- Updated dependencies [9bc9aae]
- Updated dependencies [ce7b137]
- Updated dependencies [edbfe5a]
- Updated dependencies [4c84265]
- Updated dependencies [edbfe5a]
- Updated dependencies [84b891e]
- Updated dependencies [7079a70]
- Updated dependencies [b3f33e8]
- Updated dependencies [0e05371]
- Updated dependencies [e08f672]
- Updated dependencies [edbfe5a]
- Updated dependencies [0e05371]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [cfa0527]
- Updated dependencies [927ab9b]
- Updated dependencies [0ab5fba]
- Updated dependencies [cf7975e]
- Updated dependencies [e539d35]
  - @slotform/cli@0.4.0
  - @slotform/vite@0.4.0

## 0.3.0

### Minor Changes

- 8d60035: The sidebar is one tree of plain places, groups and footer places; a group is plain or switched, and a switched group keeps the viewer on the same place when its option changes. The hidden sidebar peeks from the window's start edge, and touch opens the places in a start-edge drawer. The touch sheet is Base UI's Drawer, the touch picker list its Combobox, the code input its OTPField, Row progress its Progress and Avatar its Avatar. Picker splits into `Picker`, `PickerList` and `PickerSegments`; Table's in-cell edit, Form's steps, Columns' board, Stats' counts, Row's entry and the room density go; `@slotform/ui-core/variants` splits into `@slotform/ui-core/roster/<part>`. The UI is drawn left to right only. A read's options are a union by kind. `query` owns `@tanstack/react-query` and fills the router's context through `useRouterContext`, so a native app with `query` installs it and `react` no longer names it. `@slotform/native-ui` is no longer published. Every rename and removal is a row in `docs/procedures/consumer-migration.md`.

### Patch Changes

- @slotform/cli@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
  - @slotform/vite@0.2.0
  - @slotform/cli@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/vite@0.1.1
