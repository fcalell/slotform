---
"@slotform/react-ui": minor
"@slotform/ui-core": minor
"@slotform/react": minor
"@slotform/screens": minor
---

Breaking: the components are new. Each one is imported by its own path, `@slotform/react-ui/components/<name>`: accordion, avatar, button, canvas, check, columns, composer, confirm, copy, days, dialog, diff, digits, embed, field, files, filters, form, grid, icon, loading, look, menu, notices, order, pane, pick, progress, prose, qr, row, sandbox, screen, search, segments, setting, shell, slider, stacked, stages, stats, stepper, stone, switch, table, tag, talk-panel, text-link, thread, tip, trace, tree, wave, week and writer. The earlier components are gone, with what only they used: the `roster`, `derive` and `emit` paths of `@slotform/ui-core` among them.

Breaking: the theme has only an accent and a mode, `reactUi({ theme: { accent: 42, mode: "dark" } })`, both optional. `size`, `radius`, `edges`, `elevation`, `loading`, `hue` and `fonts` are gone, as are `data-density` and the class names of the earlier tokens. `words` takes the words the new components use.

Breaking: `react({ logo })` is gone. A screen's preview global of `@slotform/screens` sets classes only.

Breaking: a control that saves at once shows what was chosen while the promise of its `onChange`, `onPick`, `onSave`, `onRename` or `onChoose` is open, goes back when it fails and says so in a notice: every choice, the days, the lists of texts, the texts, the name of a pane, the theme and the accent do now as the switch does. `useHeld` of `@slotform/react-ui/lib/act` does it for a control of the app, in place of `useHeldDraft`.
