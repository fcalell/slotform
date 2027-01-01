# @slotform/react-ui

## 0.5.0

### Patch Changes

- ddc0db2: Greys are neutral. The accent colors only what needs attention, and no longer tints the background, the text or the buttons.
- 95e37db: Cards, accordions and tables share aligned edges in forms. Editors and reading tables keep their text in line with surrounding content. Loading sections follow the spacing of the content they replace.
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [e60124c]
- Updated dependencies [c24520b]
  - @slotform/cli@0.5.0
  - @slotform/screens@0.5.0
  - @slotform/vite@0.5.0
  - @slotform/react@0.5.0
  - @slotform/ui-core@0.5.0

## 0.4.0

### Minor Changes

- 4c3f6f1: Breaking: An act's command is `send: sent(api.x.y.mutation(), input)` or a local `onAct`, never both. A sent act reads its outcome: a refusal in the server's words, a decision owed, a result it could not show, a lost or unknown reply, or nothing applied, and offers Retry only where the act is known not to have run (a failure before the handler or a `limited` refusal) while it stands unchanged. A callback is never retried. Acts in a bar or menu carry a stable `key` (`BarAct`), and the filled act is the one marked `primary`, never the last: pending work and a failure follow the key when acts reorder or fold. New words: `actUnknown`, `actApplied` and `actDecision`. `kindOf(act)` takes no position.
- be0da0b: Breaking: The app's client is `api`, from `createApi<AppRouter>(config)`: `api.x.y.query(input)` is a `Query` paged by the operation's declaration, `api.x.y.mutation()` a `Mutation`, `useQuery(query)` the state `{ data, status, error, refreshing }`, `useMutation(mutation)` the send, `useRefresh()` an explicit refresh. `Read`, `useRead`, `createApiQueryUtils`, `ProcedureCall` and the re-exported TanStack hooks are gone. The generated schema carries each operation's `reads`, `writes` and new query `lifetime` (`"observed"` answers are never preloaded, kept after their last observer or drawn stale); the `x-slotform-reads`/`x-slotform-writes` headers and `skipAutoInvalidation` are removed. Every send carries a submission id of its own. A mutation that may have applied refreshes what its writes meet within its scope id.
- 5ce28c9: Breaking: An act asks nothing and opens nothing. `confirm`, `sheet` and `close` are gone: the app asks with a component, and the act in it runs when it is pressed. The paths `sheets`, `react/sheets`, `react/confirm` and `secret` of `@slotform/ui-core` are gone, and `Pressing` of `@slotform/react-ui/lib/act`.
  
  Breaking: `@slotform/ui-core` holds only what the components, the plugins and the apps use. The schema-made form of `form`, the task, frame, window and options hooks, the option descriptors and the port's `start`, `submissionOf`, `carry`, `issues`, `schemaOf`, `may` and `warm` are gone. `words` no longer takes the words of the earlier forms and confirmations.
- 4ccf103: `CanvasPane` has no `foot` any more: its acts stand in the bar, so that the canvas keeps its size. Pass the act that the page is about as `first`.
- 214fe47: **Breaking:** Wrap single-choice rows in `RadioGroup` from `@slotform/react-ui/components/row`. Pass `label`, `value` and `onChange` to the group. In its render function spread `getRadioProps(value)` onto each `Choice` instead of passing `name`, `chosen` and `onChoose`. The selection now follows the latest pending change across sections and stays independent of other groups.
  
  Use `type="checkbox"`, `checked` and `onChange` instead of `several` for independent choices. Pass `onChange={undefined}` for read-only review. Rename trailing display content from `value` to `fact`.
- 214fe47: **Breaking:** Update named imports and JSX for these components. Keep the same `@slotform/react-ui/components/` paths and props.
  
  | Module | Previous export | New export |
  | --- | --- | --- |
  | button | `IconButton` | `ButtonIcon` |
  | button | `IconButtonProps` | `ButtonIconProps` |
  | button | `TextButton` | `ButtonText` |
  | button | `TextButtonProps` | `ButtonTextProps` |
  | button | `Acts` | `ActionsInline` |
  | check | `TickBox` | `Checkbox` |
  | check | `CheckRow` | `CheckboxRow` |
  | composer | `Strip` | `ComposerStrip` |
  | form | `ChoiceSetting` | `SelectSetting` |
  | form | `ManySetting` | `SelectSettingMulti` |
  | grid | `ColumnsPick` | `GridColumnPicker` |
  | loading | `RowsLoading` | `LoadingRows` |
  | loading | `TextLoading` | `LoadingText` |
  | loading | `TalkLoading` | `LoadingTalk` |
- 2e267dc: The message field takes a talk aloud beside dictation. `voice` is now `dictation`, `talk` shows how a talk goes with its Mute and End, `Sound` is the sign of it for other places, and `Aloud` shows what an assistant said and where it was cut off. A radio `Choice` takes a button at its end with `beside`.
- 2660962: The style that `sealedDocument` builds holds the fonts of the look that the page uses, with their files inside. Allow `font-src data:` in the policy of the page. `adds` counts them too.
- 512c66c: `Group` takes a `lead`, a sentence about the whole group before its first row, and `Under` is gone: a sentence about one row is that row's `line`. A list that opens from a button is never cut off. It takes the room there is and scrolls inside.
- 2a08412: An icon loads its Lucide glyph on demand by name, one small module per glyph, and keeps it once loaded; until it arrives the glyph's box paints. An app no longer bundles Lucide's whole set (1.33 MB minified) because one component draws an icon.
- 8077b27: A link in `Prose` that leaves the app shows its site after its words. With the new `askLink` a link asks before it opens: the question stands at the foot of the `Pane` or `TalkPanel` that holds the text, with the site and the whole address. `linksIn` lists the addresses in a text.
- 0bb770d: The groups of `Shell` fold. The menu remembers on the device which ones are folded, and opens the one that holds the place on screen. A group with an `icon` is a line like a place and starts folded: `groups={[{ title: "Library", icon: "LibraryBig", places }]}`.
- b59e318: Breaking: the components are new. Each one is imported by its own path, `@slotform/react-ui/components/<name>`: accordion, avatar, button, canvas, check, columns, composer, confirm, copy, days, dialog, diff, digits, embed, field, files, filters, form, grid, icon, loading, look, menu, notices, order, pane, pick, progress, prose, qr, row, sandbox, screen, search, segments, setting, shell, slider, stacked, stages, stats, stepper, stone, switch, table, tag, talk-panel, text-link, thread, tip, trace, tree, wave, week and writer. The earlier components are gone, with what only they used: the `roster`, `derive` and `emit` paths of `@slotform/ui-core` among them.
  
  Breaking: the theme has only an accent and a mode, `reactUi({ theme: { accent: 42, mode: "dark" } })`, both optional. `size`, `radius`, `edges`, `elevation`, `loading`, `hue` and `fonts` are gone, as are `data-density` and the class names of the earlier tokens. `words` takes the words the new components use.
  
  Breaking: `react({ logo })` is gone. A screen's preview global of `@slotform/screens` sets classes only.
  
  Breaking: a control that saves at once shows what was chosen while the promise of its `onChange`, `onPick`, `onSave`, `onRename` or `onChoose` is open, goes back when it fails and says so in a notice: every choice, the days, the lists of texts, the texts, the name of a pane, the theme and the accent do now as the switch does. `useHeld` of `@slotform/react-ui/lib/act` does it for a control of the app, in place of `useHeldDraft`.
- edbfe5a: Breaking: A press is one submission. A write goes once under an id of its own, equal requests included, and nothing but a Retry the viewer presses, where it is known not to have run, sends that one again: a lost reply says it may have gone through and offers Check where `QueryProvider` has a `status`, and a frame's Retry asks only the reads that failed. `useMutation`'s `once` is gone. A caller's writes leave one at a time in order, an `urgent` one at once; one whose caller changed never leaves, and in flight it answers `CallerGone`. After one whose outcome is unknown, the writes that may write the same record are held, saying why with Discard (`words.actHeld`), until its status or a read settles it; unrelated and `urgent` ones leave. The mutation cache keeps no input. `useAttempt`, `Acting.attempt`, `createLanes` and `retireOnCallerChange` are gone (`useAct`, `useActs` and `acting.press(key)`), `Reason` takes `recover`, and every entry of a `more` menu carries a `key`: an act without one, or two sharing one, throws.
- b3f33e8: A plugin contributes to another plugin's slots through `slotsOf<typeof owner>("owner")` without loading the owner's package, so React UI's tie to Screens, Vite's to API and the database's to Cloudflare, Node and Screens are optional peers: a React UI site installs no API, oRPC, Hono, Drizzle or CASL. The CLI reads the Slotform package closure from the manifests, `slotform link` maps the checkout's packages from its workspace and refuses a build older than its sources, and a scaffolded `check-types` is `tsc -b` for every layout. Cloudflare's local state directory is its `localState` slot.
- d870dd8: `Pane` takes `editing`: while what it shows is being changed, Cancel and the act that saves take the place of every other act of its bar.
- aeb5300: Human text is Plus Jakarta Sans (`@fontsource-variable/plus-jakarta-sans`, upright and italic, weights 200 to 800) with a metric Arial fallback; IBM Plex Mono stays for technical detail.
- 214fe47: React UI replaces Base UI with UI SDK. Nested popups close one at a time. Pickers show every result and let keyboard users reach a locked option to read its reason without selecting it.
  
  **Breaking:** Remove imports of the raw `toasts` manager from `@slotform/react-ui/lib/toast`. Post with `toast(sentence, options)`, reuse `options.id` to replace a notice in place, and call `dismiss(id)` to take it down. Only the final notice's `onGone` runs on removal.
  
  Failures stay first and every notice remains actionable when expanded. A hidden notice gets its full time when revealed. Hover, focus, an inactive window and a blocking dialog pause the clock.
  
  Password fields keep leading and trailing spaces, including while revealed. Keyboard users can move eligible calendar events and open tips on focus. Filters report expansion separately from active filters. Sealed pages resize for nested panels and late search results.
  
  Thread measures fewer messages while saving the reading position. Loaded replies stay mounted so scrolling preserves focus, expanded content and browser search.
  
  Theme, accent, tree folds and column visibility follow changes in other tabs. System keeps following the device even when the app has a fixed default. Invalid saved accents fall back to the stylesheet. When storage is blocked, choices last for the current page.
  
  **Breaking:** Replace `<a href={href} onClick={follow}>…</a>` with `<Follow><a href={href}>…</a></Follow>` from `@slotform/react-ui/lib/navigate`. Regenerate the app entry with `slotform generate`. The generated router binding replaces the separate `lib/not-found` binding. Custom navigation bridges no longer provide a `preloadRoute` stub.
  
  Routed apps use the optional `@tanstack/react-router` peer for link navigation and intent preloading. Use `router.buildLocation({ to, params, search }).href` to check a destination against the app's route tree. Plain anchors no longer trigger document-wide preloading.
- b2f1618: Reads bind to TanStack Query directly: the read port no longer carries hooks, and ui-core calls `useQueries`, `useInfiniteQuery` and `useMutation` itself (`@tanstack/react-query` is an optional peer of ui-core).
- 89ed6cf: What runs elsewhere has one look. A `Place` of the menu takes `running`, such as a talk on another device, and a small window shows it in the bar of each pane. `RunningStrip` shows it in a message field, with what ends it there and what brings it here. A talk has the state `working`.
- 7297def: `Sandbox` draws a page built with `seal` and `sealedDocument`: it wears the look of the app, is as high as its content and has no ground of its own. It takes `onOpen` and `onEnd` in place of `ref`. The page starts with `SEALED_OPENING`, and `takePress` says whether a person pressed something inside.
- 5c3f641: Breaking: Derived data is `select()`: a selection's `.at(fn)` is `.select(fn)` (`api.x.get.query({ id }).select((x) => x.name)`), and `combine([a, b], fn)` is `select([a, b], fn)` from `@slotform/ui-core/read`.
- 214fe47: **Breaking:** Rename `PickRow` to `SelectRow` and `ManyRow` to `SelectRowMulti` in imports from `@slotform/react-ui/components/pick` and in JSX.
  
  On `SelectRowMulti`, keep `onChange(values)` to replace the entire selection or use `onPick(id, selected)` instead to save each choice independently. Only the pending choice waits and rolls back if its save fails. Adding a choice with `turned` now keeps selected IDs missing from the options.
- ecacf97: Breaking: "Select all" picks what the server counted. `Table`'s `choose` takes `all`, the selection read of the mutation the acts send, and `revision`, a row's revision; a `Picked` is `{ ids, revisions? }` or `{ query, except, snapshot, count }`, `selectionOf(picked)` is what the mutation takes and `pickedCount(picked)` its size. Without `all` the head tick picks the rows loaded, and a pick whose query is no longer the read's is cleared. `ActionBar`'s `chosen.of` is left out until the server has counted. `chosenWhere` is gone.
- 214fe47: Use `useForm` from `@slotform/ui-core/react/form` to bind a typed draft to existing controls and acts. UI Core uses `@tanstack/react-form@1.33.6` for ordinary values and validation. Put credentials in `privateValues` to keep them out of the form library. Pass a refused field's `focus` to its enclosing `EditRow` to reveal it.
  
  **Breaking for custom bindings:** implement `ReadPort.issues(error)` to return refusal issues in order and `ReadPort.heldBy()` to capture the current act's held-write listener. Apps using the supplied Query provider only need to upgrade the packages together.
- 214fe47: **Breaking:** Replace `Slider`’s `onMove` and local preview state with a child function receiving `{ value, control }`. Render `control` where the slider belongs and format `value` for the live label. Without a live label, keep using `Slider` without children.
  
  Return the save promise from `onChange`. The handle and label move together through preview, save and rollback. Holding an arrow key commits once on release or blur. Escape cancels a drag without saving.
- 75490d9: A failed act's toast names the act (`subject`) and stands under the act's own id: a repeated failure of the same act replaces its toast in place, keeping one Retry, while failures of different acts each keep their own Retry, and the toast leaves once the act succeeds. Retry holds its own pending state while the act runs again (`attempt` returns the attempt's settling). `ActPlatform` adds `dismiss(id)`; `ToastOptions` add `id` and `subject`.

### Patch Changes

- efeff61: `Canvas` no longer pans or zooms when an input method uses its shortcut keys to compose text.
- 214fe47: `Composer` keeps the text selection and scroll position when the app enables or disables attachments. The field keeps focus if it had it and does not take it back after you move away.
  
  A failed `Sandbox` immediately stops listening, clears its timers and discards any unused press. Keeping it mounted no longer extends the wait before another page can open.
- 214fe47: A zero-duration recording no longer looks fully played when the previous playback position is still set.
- 74a89cd: The guides hold only what the types, the hover hints and the errors do not say: traps, limits set from outside and steps a person takes. Pages that described components, options and screen patterns are gone, and an app is no longer told to take the nearest existing component instead of a new design.
- 214fe47: Enter starts a new line in a multiline `TextBox`. Escape cancels a pane rename. Inline confirmation focuses Cancel and restores focus only if it was lost.
  
  In `Composer`, Ctrl+Enter and Command+Enter work only when Send is visible and give the same feedback as pressing it. `Grid`, `Order`, `Pick` and `Writer` leave unrelated modified shortcuts alone instead of moving rows or selecting options.
- 214fe47: The mobile `Shell` menu stays closed when you return to a page with Back or Forward after following a menu link.
- b059958: An icon draws when its glyph arrives, in a compiled app too: one first drawn before its file had loaded stayed a grey square. One whose file failed to load is asked for again the next time it is drawn. A story's shot waits for its icons.
- 214fe47: Multiple-choice pickers keep each pending choice independent. A failed save rolls back only that choice, and pressing a pending choice again no longer sends another save. UI Core's `createActs` now provides `useHeldSet`, also available from `@slotform/react-ui/lib/act`.
  
  Remote pickers show the supplied loading or failure message while searching. The whole search row focuses the input.
- 214fe47: `Stepper` now steps from `min` without decimal drift and stops at the last full step within `max`. A value between steps moves to the next step in the chosen direction.
- 214fe47: `TextRow.onSave(value, initial)` uses the callback and text from when editing began, so a refreshed record cannot replace the revision under a draft. Validation stays live. `Order.onOrder(next, previous)` supplies the preceding order. Tree expansion and table column choices now persist independently across tabs.
  
  Set `Pane`'s `removal.revision` to close an open confirmation when the reviewed target changes.
  
  `ListRow` and `TextList` allow one list save at a time. Keep typing while it saves, then add or remove a value after it settles.
- e2b74ee: Align search and filter controls with the edges of the pane. Long links and other unbroken text now wrap inside a `Note`.
- 214fe47: On narrow screens, `FileLine` keeps the file name and upload error visible and moves Try again and Remove together when space runs short.
  
  The `EditCard` focus ring no longer crosses the note. Adjacent photos in `Composer` no longer block part of the Remove button’s touch target.
- 42adbda: Build file routes into static HTML and a sitemap with `react({ rendering: "static" })`. Even on large pages, visitors can read the content and follow section links before JavaScript loads. Hydrate the complete page in the browser, including its initial icons, theme and navigation state.
- 9abfe9d: The label of a `Setting` takes a second line again when it is longer than its column.
- 214fe47: Space toggles a switch. Enter follows the form’s normal submission behavior without toggling it. Checkboxes expose mixed and disabled states. Grid keeps Shift range selection and moves focus between matching controls with the arrow keys.
  
  Theme and accent choices no longer add generated fields to forms. Avatars retry a failed image when its address is selected again after a change.
  
  Accordion and Fold render their contents only while open. Closing from inside returns lost focus to the trigger.
- 4f7845c: A shot waits, for up to five seconds, until reads, icons, images and a canvas's arrangement have arrived, so it shows the screen and not its placeholders.
- 214fe47: Icons named in the app still render immediately. The browser now loads the Lucide catalog only when it needs an icon that was not bundled with the page.
- 214fe47: Local picker searches and `Writer` mentions put an exact title match first, ignoring case. They also find accented names without typing the accents when the search language treats those letters as equivalent.
  
  In pickers that accept free text, press Down past the suggestions to use your own spelling. Enter selects the highlighted suggestion or accepts your text when there are no suggestions.
- Updated dependencies [4c3f6f1]
- Updated dependencies [2cdeada]
- Updated dependencies [6bdf021]
- Updated dependencies [1518066]
- Updated dependencies [59b3a32]
- Updated dependencies [be0da0b]
- Updated dependencies [15c87cf]
- Updated dependencies [5ce28c9]
- Updated dependencies [eb72214]
- Updated dependencies [ee8a297]
- Updated dependencies [dd2fe18]
- Updated dependencies [69f3abe]
- Updated dependencies [93f123d]
- Updated dependencies [03ab5c6]
- Updated dependencies [edbfe5a]
- Updated dependencies [b5ca1c8]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [e8dbdf6]
- Updated dependencies [edbfe5a]
- Updated dependencies [fdc6c26]
- Updated dependencies [de1ec28]
- Updated dependencies [248824f]
- Updated dependencies [14b1e70]
- Updated dependencies [e221afb]
- Updated dependencies [83b79a9]
- Updated dependencies [c200cff]
- Updated dependencies [938d9ec]
- Updated dependencies [6b06a7b]
- Updated dependencies [e035abf]
- Updated dependencies [0fce386]
- Updated dependencies [8377231]
- Updated dependencies [c267d39]
- Updated dependencies [ffd8de0]
- Updated dependencies [926b09d]
- Updated dependencies [74a89cd]
- Updated dependencies [b059958]
- Updated dependencies [214fe47]
- Updated dependencies [3480868]
- Updated dependencies [9bc9aae]
- Updated dependencies [ce7b137]
- Updated dependencies [edbfe5a]
- Updated dependencies [4c84265]
- Updated dependencies [b59e318]
- Updated dependencies [edbfe5a]
- Updated dependencies [edbfe5a]
- Updated dependencies [84b891e]
- Updated dependencies [edbfe5a]
- Updated dependencies [7079a70]
- Updated dependencies [b3f33e8]
- Updated dependencies [214fe47]
- Updated dependencies [0e05371]
- Updated dependencies [aeb5300]
- Updated dependencies [e08f672]
- Updated dependencies [edbfe5a]
- Updated dependencies [0e05371]
- Updated dependencies [42adbda]
- Updated dependencies [b2f1618]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [57266ce]
- Updated dependencies [3fe974a]
- Updated dependencies [08e7243]
- Updated dependencies [be2247b]
- Updated dependencies [0de9273]
- Updated dependencies [56dd2e4]
- Updated dependencies [f423859]
- Updated dependencies [214fe47]
- Updated dependencies [df88506]
- Updated dependencies [caa0aa1]
- Updated dependencies [d3f906b]
- Updated dependencies [ad0fbba]
- Updated dependencies [8dcab5d]
- Updated dependencies [b59e318]
- Updated dependencies [742eacb]
- Updated dependencies [c427935]
- Updated dependencies [5c3f641]
- Updated dependencies [ecacf97]
- Updated dependencies [47a1fa6]
- Updated dependencies [65defb7]
- Updated dependencies [17a6f46]
- Updated dependencies [214fe47]
- Updated dependencies [cfa0527]
- Updated dependencies [4f7845c]
- Updated dependencies [2eb22d8]
- Updated dependencies [927ab9b]
- Updated dependencies [0ab5fba]
- Updated dependencies [d24b21a]
- Updated dependencies [ba3e422]
- Updated dependencies [7c21ea8]
- Updated dependencies [75490d9]
- Updated dependencies [2ee3c47]
- Updated dependencies [cf7975e]
- Updated dependencies [e539d35]
  - @slotform/ui-core@0.4.0
  - @slotform/cli@0.4.0
  - @slotform/screens@0.4.0
  - @slotform/react@0.4.0
  - @slotform/vite@0.4.0

## 0.3.0

### Minor Changes

- 8d60035: The sidebar is one tree of plain places, groups and footer places; a group is plain or switched, and a switched group keeps the viewer on the same place when its option changes. The hidden sidebar peeks from the window's start edge, and touch opens the places in a start-edge drawer. The touch sheet is Base UI's Drawer, the touch picker list its Combobox, the code input its OTPField, Row progress its Progress and Avatar its Avatar. Picker splits into `Picker`, `PickerList` and `PickerSegments`; Table's in-cell edit, Form's steps, Columns' board, Stats' counts, Row's entry and the room density go; `@slotform/ui-core/variants` splits into `@slotform/ui-core/roster/<part>`. The UI is drawn left to right only. A read's options are a union by kind. `query` owns `@tanstack/react-query` and fills the router's context through `useRouterContext`, so a native app with `query` installs it and `react` no longer names it. `@slotform/native-ui` is no longer published. Every rename and removal is a row in `docs/procedures/consumer-migration.md`.

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/ui-core@0.3.0
  - @slotform/screens@0.3.0
  - @slotform/react@0.3.0
  - @slotform/auth@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Patch Changes

- 97df5ac: A Pane bar too narrow for its title's floor, the context pick whole and its acts moves the context pick to the first row of More, which opens the same list, from `contextWhole` and the new `context-whole:` container variant.
- 34c1b38: A pick's trigger is named by its label and the words it shows whether it holds a value or not: an empty box's hint ("Choose" in a row, a field's placeholder) and a folded pick of several's count join the label in its accessible name, so axe's label-content-name-mismatch passes on touch.
  
  On the phone a pick's accessibility value is the words its trigger shows, the hint of an empty box included.
- e0e62c3: The Shell draws no empty switcher region; a touch row's title keeps its reading width and its end group steps under it; a short table column fits its values; one Pane a page draws the breadcrumb trail; a record head's overline is never cut and breaks only between parts; a row's line breaks a URL at its separators and never widens its row; a canvas that opens on a chosen node keeps every other node whole at the pane's start and clear of the zoom stack, and where no pan does that its place wins and the region says so (`data-place-wins`).
- d481888: A checkbox is a block-level flex box, so inside its block field wrapper it stands centred on its host: a Table's tick boxes no longer sit 2 to 3 px above their cell's centre.
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
- Updated dependencies [bfef2b8]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
- Updated dependencies [c8e624f]
- Updated dependencies [cedbe2b]
  - @slotform/vite@0.2.0
  - @slotform/auth@0.2.0
  - @slotform/screens@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/react@0.2.0

## 0.1.1

### Patch Changes

- Updated dependencies [99c0d19]
  - @slotform/auth@0.1.1
  - @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/react@0.1.1
  - @slotform/screens@0.1.1
  - @slotform/vite@0.1.1
